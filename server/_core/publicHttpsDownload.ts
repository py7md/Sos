import { lookup as dnsLookup } from "node:dns/promises";
import type { LookupAddress } from "node:dns";
import type { LookupFunction } from "node:net";
import { isIP } from "node:net";
import { request as httpsRequest } from "node:https";

const REQUEST_TIMEOUT_MS = 15_000;
const MAX_REDIRECTS = 3;

export class DownloadSizeLimitError extends Error {
  constructor() {
    super("Downloaded file exceeds the allowed size");
    this.name = "DownloadSizeLimitError";
  }
}

type DownloadResult =
  | { redirect: URL }
  | { buffer: Buffer; contentType: string | null };

function isPublicAddress(address: string): boolean {
  const family = isIP(address);
  if (family === 4) {
    const octets = address.split(".").map(Number);
    const value = (((octets[0] << 24) >>> 0) + (octets[1] << 16) + (octets[2] << 8) + octets[3]) >>> 0;
    const inRange = (network: number, prefix: number) => {
      const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
      return (value & mask) === (network & mask);
    };
    const blocked: Array<[number, number]> = [
      [0x00000000, 8], // unspecified/current network
      [0x0a000000, 8], // private
      [0x64400000, 10], // carrier-grade NAT
      [0x7f000000, 8], // loopback
      [0xa9fe0000, 16], // link-local and cloud metadata
      [0xac100000, 12], // private
      [0xc0000000, 24], // protocol assignments
      [0xc0000200, 24], // documentation
      [0xc0586300, 24], // deprecated 6to4 relay anycast
      [0xc0a80000, 16], // private
      [0xc6120000, 15], // benchmarking
      [0xc6336400, 24], // documentation
      [0xcb007100, 24], // documentation
      [0xe0000000, 4], // multicast
      [0xf0000000, 4], // reserved/broadcast
    ];
    return !blocked.some(([network, prefix]) => inRange(network, prefix));
  }

  if (family === 6) {
    const normalized = address.toLowerCase().split("%")[0];
    const [firstPart = "0", secondPart = "0"] = normalized.split(":");
    const firstHextet = Number.parseInt(firstPart || "0", 16);
    const secondHextet = Number.parseInt(secondPart || "0", 16);
    // Permit global-unicast 2000::/3 only. Exclude transition/documentation
    // ranges that can tunnel to or represent non-public destinations.
    return firstHextet >= 0x2000 && firstHextet <= 0x3fff &&
      !(firstHextet === 0x2001 && (secondHextet === 0x0db8 || secondHextet === 0x0000)) &&
      !normalized.startsWith("2002:");
  }

  return false;
}

function validateHttpsUrl(url: URL): void {
  if (url.protocol !== "https:" || url.username || url.password) {
    throw new Error("Only public HTTPS URLs are permitted");
  }
  if (url.port && url.port !== "443") {
    throw new Error("Only the standard HTTPS port is permitted");
  }
}

async function resolvePublicAddresses(hostname: string): Promise<LookupAddress[]> {
  const unwrappedHost = hostname.replace(/^\[|\]$/g, "");
  const addresses = isIP(unwrappedHost)
    ? [{ address: unwrappedHost, family: isIP(unwrappedHost) as 4 | 6 }]
    : await dnsLookup(unwrappedHost, { all: true, verbatim: true });

  if (addresses.length === 0 || addresses.some(({ address }) => !isPublicAddress(address))) {
    throw new Error("The HTTPS destination must resolve only to public IP addresses");
  }
  return addresses;
}

async function requestOnce(url: URL, maxBytes: number): Promise<DownloadResult> {
  const hostname = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = await resolvePublicAddresses(hostname);
  const pinnedLookup: LookupFunction = (_requestedHost, options, callback) => {
    if (options.all) callback(null, addresses);
    else callback(null, addresses[0].address, addresses[0].family);
  };

  return new Promise((resolve, reject) => {
    let settled = false;
    const rejectOnce = (error: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      reject(error);
    };
    const resolveOnce = (result: DownloadResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      resolve(result);
    };

    const request = httpsRequest(url, {
      method: "GET",
      lookup: pinnedLookup,
      servername: isIP(hostname) ? undefined : hostname,
    }, response => {
      const status = response.statusCode ?? 0;
      const location = response.headers.location;
      if (status >= 300 && status < 400 && location) {
        response.resume();
        resolveOnce({ redirect: new URL(location, url) });
        return;
      }
      if (status !== 200) {
        response.resume();
        rejectOnce(new Error(`HTTPS download failed with status ${status}`));
        return;
      }

      const contentLength = Number(response.headers["content-length"]);
      if (Number.isFinite(contentLength) && contentLength > maxBytes) {
        response.destroy();
        rejectOnce(new DownloadSizeLimitError());
        return;
      }

      const chunks: Buffer[] = [];
      let totalBytes = 0;
      response.on("data", (chunk: Buffer | string) => {
        const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        totalBytes += buffer.length;
        if (totalBytes > maxBytes) {
          response.destroy();
          rejectOnce(new DownloadSizeLimitError());
          return;
        }
        chunks.push(buffer);
      });
      response.on("end", () => resolveOnce({
        buffer: Buffer.concat(chunks, totalBytes),
        contentType: response.headers["content-type"] ?? null,
      }));
      response.on("error", rejectOnce);
    });

    const timeout = setTimeout(() => request.destroy(new Error("HTTPS download timed out")), REQUEST_TIMEOUT_MS);
    request.on("error", rejectOnce);
    request.end();
  });
}

export async function downloadPublicHttps(urlInput: string, maxBytes: number): Promise<{ buffer: Buffer; contentType: string | null }> {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) {
    throw new Error("A positive safe download limit is required");
  }

  let url: URL;
  try {
    url = new URL(urlInput);
  } catch {
    throw new Error("The download URL is invalid");
  }

  for (let redirects = 0; ; redirects += 1) {
    validateHttpsUrl(url);
    const result = await requestOnce(url, maxBytes);
    if ("buffer" in result) return result;
    if (redirects >= MAX_REDIRECTS) throw new Error("Too many HTTPS redirects");
    url = result.redirect;
  }
}
