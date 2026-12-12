import crypto from "node:crypto";
import type { Request, Response, NextFunction } from "express";

const COOKIE = "br_session";
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

const password = process.env.APP_PASSWORD ?? "";
export const authRequired = password.length > 0;
const secret = process.env.SESSION_SECRET || password;

if (!authRequired) {
  if (process.env.NODE_ENV === "production") {
    throw new Error("APP_PASSWORD must be set in production, otherwise anyone could edit your shelf.");
  }
  console.warn("APP_PASSWORD is not set: login is disabled (development only).");
}

const sign = (value: string) => crypto.createHmac("sha256", secret).update(value).digest("base64url");

const sameHash = (a: string, b: string) =>
  crypto.timingSafeEqual(
    crypto.createHash("sha256").update(a).digest(),
    crypto.createHash("sha256").update(b).digest(),
  );

export function isAuthenticated(req: Request): boolean {
  if (!authRequired) return true;
  const token: string | undefined = req.cookies?.[COOKIE];
  if (!token) return false;
  const [issued, sig] = token.split(".");
  if (!issued || !sig || !sameHash(sig, sign(issued))) return false;
  return Date.now() - Number(issued) < MAX_AGE_MS;
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (isAuthenticated(req)) return next();
  res.status(401).json({ error: "Please log in." });
}

// A small in-memory brake on password guessing: 10 tries per 15 minutes per IP.
const attempts = new Map<string, { count: number; since: number }>();
const WINDOW_MS = 15 * 60 * 1000;

export function login(req: Request, res: Response) {
  const ip = req.ip ?? "unknown";
  const now = Date.now();
  const a = attempts.get(ip);
  const entry = a && now - a.since < WINDOW_MS ? a : { count: 0, since: now };
  if (entry.count >= 10) {
    return res.status(429).json({ error: "Too many attempts. Try again in a few minutes." });
  }
  const given = typeof req.body?.password === "string" ? req.body.password : "";
  if (!authRequired || !sameHash(given, password)) {
    entry.count++;
    attempts.set(ip, entry);
    return res.status(401).json({ error: "Wrong password." });
  }
  attempts.delete(ip);
  const issued = String(now);
  res.cookie(COOKIE, `${issued}.${sign(issued)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: MAX_AGE_MS,
  });
  res.json({ ok: true });
}

export function logout(_req: Request, res: Response) {
  res.clearCookie(COOKIE);
  res.json({ ok: true });
}
