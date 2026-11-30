import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "projecthub_session";
const MAX_AGE_SECONDS = 60 * 60 * 12;

export interface Session {
  role: "admin";
  exp: number;
}

export function authConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD);
}

export function apiKeyConfigured(): boolean {
  return Boolean(process.env.API_KEY);
}

export function safeEqual(left: string, right: string): boolean {
  const a = createHash("sha256").update(left).digest();
  const b = createHash("sha256").update(right).digest();
  return timingSafeEqual(a, b);
}

function signingSecret(): string {
  const dedicated = process.env.AUTH_SECRET;
  if (dedicated && dedicated.length >= 16) return dedicated;
  return createHash("sha256").update(`projecthub:${process.env.ADMIN_PASSWORD ?? ""}`).digest("hex");
}

export function createSessionToken(now = Date.now()): string {
  const body = Buffer.from(JSON.stringify({ role: "admin", exp: now + MAX_AGE_SECONDS * 1000 } satisfies Session)).toString("base64url");
  const sig = createHmac("sha256", signingSecret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function readSessionToken(token: string | undefined | null, now = Date.now()): Session | null {
  if (!token || !authConfigured()) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = createHmac("sha256", signingSecret()).update(body).digest("base64url");
  if (!safeEqual(sig, expected)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as Session;
    if (parsed.role !== "admin" || typeof parsed.exp !== "number" || parsed.exp < now) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function readCookie(header: string | null, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return undefined;
}

export function sessionFromRequest(request: Request, now = Date.now()): Session | null {
  return readSessionToken(readCookie(request.headers.get("cookie"), SESSION_COOKIE), now);
}

export function apiKeyMatches(request: Request): boolean {
  const expected = process.env.API_KEY;
  if (!expected) return false;
  const header = request.headers.get("x-api-key") || "";
  const bearer = request.headers.get("authorization") || "";
  const presented = header || (bearer.toLowerCase().startsWith("bearer ") ? bearer.slice(7).trim() : "");
  if (!presented) return false;
  return safeEqual(presented, expected);
}

export function sessionCookie(token: string, secure: boolean): string {
  const parts = [`${SESSION_COOKIE}=${token}`, "HttpOnly", "Path=/", "SameSite=Lax", `Max-Age=${MAX_AGE_SECONDS}`];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

export function clearSessionCookie(secure: boolean): string {
  const parts = [`${SESSION_COOKIE}=`, "HttpOnly", "Path=/", "SameSite=Lax", "Max-Age=0"];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

export function cookieSecure(request: Request): boolean {
  if (process.env.COOKIE_SECURE === "true") return true;
  if (process.env.COOKIE_SECURE === "false") return false;
  return request.headers.get("x-forwarded-proto") === "https";
}
