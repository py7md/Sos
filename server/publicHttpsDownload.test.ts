import { describe, expect, it } from "vitest";
import { downloadPublicHttps } from "./_core/publicHttpsDownload";

describe("downloadPublicHttps destination checks", () => {
  it.each([
    ["http://example.com/image.png", /public HTTPS/],
    ["https://127.0.0.1/private", /public IP/],
    ["https://169.254.169.254/latest/meta-data", /public IP/],
    ["https://[::1]/private", /public IP/],
    ["https://example.com:444/image.png", /standard HTTPS port/],
    ["not a URL", /URL is invalid/],
  ])("rejects unsafe destination %s before connecting", async (url, error) => {
    await expect(downloadPublicHttps(url, 1024)).rejects.toThrow(error);
  });
});
