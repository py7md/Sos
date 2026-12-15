import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import type { Express, Request, Response } from "express";
import { parse as parseCookie } from "cookie";
import { SignJWT, jwtVerify } from "jose";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "../db";
import { reports, siteSettings } from "../../drizzle/schema";
import { defaultSiteContent, siteContentSchema } from "@shared/siteContent";
import { withLatestSiteContentAdditions } from "@shared/siteContentDefaults";
import { getSessionCookieOptions } from "./cookies";

const COOKIE = "tawarinet_admin_session";
const SESSION_AGE_MS = 8 * 60 * 60 * 1000;
const SESSION_AGE_SECONDS = SESSION_AGE_MS / 1000;
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "";
const attempts = new Map<string, { count: number; resetAt: number }>();
const reportRequests = new Map<string, { count: number; resetAt: number }>();
const reportSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(6).max(30).regex(/^[+\d\s().-]+$/),
  networkName: z.string().trim().min(2).max(120),
  issue: z.string().trim().min(8).max(2000),
});
const statusSchema = z.object({ status: z.enum(["new", "contacted", "completed"]) });

function key() {
  const base = process.env.MANUS_JWT_SECRET;
  if (!base) throw new Error("Application signing secret is unavailable");
  return createHmac("sha256", base).update("tawarinet-admin-session-v1").digest();
}
function clientIp(req: Request) {
  return req.ip || req.socket.remoteAddress || "unknown";
}
function limited(store: Map<string, { count: number; resetAt: number }>, id: string, max: number, windowMs: number) {
  const now = Date.now();
  const current = store.get(id);
  if (!current || current.resetAt <= now) {
    store.set(id, { count: 1, resetAt: now + windowMs });
    if (store.size > 5000) for (const [key, value] of store) if (value.resetAt <= now) store.delete(key);
    return false;
  }
  current.count += 1;
  return current.count > max;
}
function originMatches(req: Request) {
  const origin = req.get("origin");
  const forwardedHost = req.get("x-forwarded-host");
  const host = (forwardedHost ?? req.get("host") ?? "").split(",")[0].trim().toLowerCase();
  if (!origin || !host) return false;
  try { return new URL(origin).host.toLowerCase() === host; } catch { return false; }
}
async function isAdmin(req: Request) {
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) return false;
  const token = parseCookie(req.headers.cookie ?? "")[COOKIE];
  if (!token) return false;
  try {
    const verified = await jwtVerify(token, key(), { issuer: "tawarinet-admin", audience: "admin-panel" });
    return verified.payload.sub === ADMIN_EMAIL;
  } catch { return false; }
}
function unavailable(res: Response) {
  res.status(503).json({ error: "الخدمة غير مهيأة بعد. راجع إعدادات الخادم." });
}

export function registerBusinessRoutes(app: Express) {
  app.get("/api/site-content", async (_req, res) => {
    const db = await getDb();
    if (!db) return res.set("Cache-Control", "no-store").json({ content: defaultSiteContent });
    try {
      const rows = await db.select().from(siteSettings).where(eq(siteSettings.id, 1)).limit(1);
      if (!rows.length) return res.set("Cache-Control", "no-store").json({ content: defaultSiteContent });
      const stored = siteContentSchema.safeParse(JSON.parse(rows[0].content));
      return res.set("Cache-Control", "no-store").json({ content: stored.success ? withLatestSiteContentAdditions(stored.data) : defaultSiteContent });
    } catch (error) {
      console.error("[SiteContent] Read failed", error instanceof Error ? error.message : "unknown error");
      return res.status(503).set("Cache-Control", "no-store").json({ error: "تعذر تحميل محتوى الموقع." });
    }
  });

  app.get("/api/admin/me", async (req, res) => {
    if (!ADMIN_EMAIL || !ADMIN_PASSWORD) return unavailable(res);
    res.set("Cache-Control", "no-store").json({ authenticated: await isAdmin(req) });
  });
  app.post("/api/admin/login", async (req, res) => {
    const ip = clientIp(req);
    if (limited(attempts, ip, 5, 15 * 60 * 1000)) return res.status(429).json({ error: "محاولات كثيرة. حاول لاحقًا." });
    if (!originMatches(req)) return res.status(403).json({ error: "طلب غير مسموح." });
    if (!ADMIN_EMAIL || !ADMIN_PASSWORD) return unavailable(res);
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const supplied = scryptSync(password, "tawarinet-admin-password-v1", 64);
    const expected = scryptSync(ADMIN_PASSWORD, "tawarinet-admin-password-v1", 64);
    if (email !== ADMIN_EMAIL || !timingSafeEqual(supplied, expected)) return res.status(401).json({ error: "البريد أو كلمة المرور غير صحيحة." });
    attempts.delete(ip);
    const token = await new SignJWT({ role: "admin" }).setProtectedHeader({ alg: "HS256" }).setSubject(ADMIN_EMAIL).setIssuer("tawarinet-admin").setAudience("admin-panel").setIssuedAt().setExpirationTime("8h").sign(key());
    res.cookie(COOKIE, token, { ...getSessionCookieOptions(req), maxAge: SESSION_AGE_MS });
    res.set("Cache-Control", "no-store").json({ authenticated: true });
  });
  app.post("/api/admin/logout", (req, res) => {
    if (!originMatches(req)) return res.status(403).json({ error: "طلب غير مسموح." });
    res.clearCookie(COOKIE, { ...getSessionCookieOptions(req), maxAge: 0 });
    res.status(200).json({ authenticated: false });
  });
  app.get("/api/admin/site-content", async (req, res) => {
    if (!(await isAdmin(req))) return res.status(401).json({ error: "يلزم تسجيل دخول الأدمن." });
    const db = await getDb();
    if (!db) return res.status(503).json({ error: "قاعدة البيانات غير متاحة." });
    try {
      const rows = await db.select().from(siteSettings).where(eq(siteSettings.id, 1)).limit(1);
      if (!rows.length) return res.set("Cache-Control", "no-store").json({ content: defaultSiteContent });
      const stored = siteContentSchema.safeParse(JSON.parse(rows[0].content));
      if (!stored.success) return res.status(500).json({ error: "المحتوى المحفوظ غير صالح. يرجى مراجعة الدعم." });
      return res.set("Cache-Control", "no-store").json({ content: withLatestSiteContentAdditions(stored.data) });
    } catch (error) {
      console.error("[SiteContent] Admin read failed", error instanceof Error ? error.message : "unknown error");
      return res.status(503).json({ error: "تعذر تحميل إعدادات الموقع." });
    }
  });
  app.put("/api/admin/site-content", async (req, res) => {
    if (!(await isAdmin(req))) return res.status(401).json({ error: "يلزم تسجيل دخول الأدمن." });
    if (!originMatches(req)) return res.status(403).json({ error: "طلب غير مسموح." });
    const parsed = siteContentSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "تحقق من الحقول وأعد المحاولة.", details: parsed.error.flatten() });
    const db = await getDb();
    if (!db) return res.status(503).json({ error: "قاعدة البيانات غير متاحة." });
    try {
      await db.insert(siteSettings).values({ id: 1, content: JSON.stringify(parsed.data) })
        .onDuplicateKeyUpdate({ set: { content: JSON.stringify(parsed.data), updatedAt: new Date() } });
      return res.set("Cache-Control", "no-store").json({ success: true, content: parsed.data });
    } catch (error) {
      console.error("[SiteContent] Save failed", error instanceof Error ? error.message : "unknown error");
      return res.status(503).json({ error: "تعذر حفظ المحتوى الآن. حاول مرة أخرى لاحقًا." });
    }
  });
  app.post("/api/reports", async (req, res) => {
    const ip = clientIp(req);
    if (limited(reportRequests, ip, 5, 60 * 60 * 1000)) return res.status(429).json({ error: "تم تجاوز عدد المحاولات. حاول لاحقًا." });
    if (!originMatches(req)) return res.status(403).json({ error: "تعذر التحقق من مصدر الطلب." });
    const parsed = reportSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "تحقق من الحقول وأعد المحاولة." });
    const db = await getDb();
    if (!db) return res.status(503).json({ error: "حفظ البلاغات غير متاح مؤقتًا." });
    try {
      await db.insert(reports).values(parsed.data);
      res.status(201).set("Cache-Control", "no-store").json({ message: "تم استلام بلاغك بنجاح." });
    } catch (error) {
      console.error("[Reports] Save failed", error instanceof Error ? error.message : "unknown error");
      res.status(503).json({ error: "تعذر حفظ البلاغ الآن. حاول مرة أخرى لاحقًا." });
    }
  });
  app.get("/api/admin/reports", async (req, res) => {
    if (!(await isAdmin(req))) return res.status(401).json({ error: "يلزم تسجيل دخول الأدمن." });
    const db = await getDb();
    if (!db) return res.status(503).json({ error: "قاعدة البيانات غير متاحة." });
    try {
      const rows = await db.select().from(reports).orderBy(desc(reports.createdAt)).limit(500);
      res.set("Cache-Control", "no-store").json({ reports: rows });
    } catch (error) {
      console.error("[Reports] List failed", error instanceof Error ? error.message : "unknown error");
      res.status(503).json({ error: "تعذر تحميل البلاغات." });
    }
  });
  app.patch("/api/admin/reports/:id/status", async (req, res) => {
    if (!(await isAdmin(req))) return res.status(401).json({ error: "يلزم تسجيل دخول الأدمن." });
    if (!originMatches(req)) return res.status(403).json({ error: "طلب غير مسموح." });
    const id = Number(req.params.id);
    const parsed = statusSchema.safeParse(req.body);
    if (!Number.isSafeInteger(id) || id < 1 || !parsed.success) return res.status(400).json({ error: "طلب غير صالح." });
    const db = await getDb();
    if (!db) return res.status(503).json({ error: "قاعدة البيانات غير متاحة." });
    const existing = await db.select({ id: reports.id }).from(reports).where(eq(reports.id, id)).limit(1);
    if (existing.length === 0) return res.status(404).json({ error: "البلاغ غير موجود." });
    await db.update(reports).set({ status: parsed.data.status }).where(eq(reports.id, id));
    res.set("Cache-Control", "no-store").json({ success: true });
  });
}
