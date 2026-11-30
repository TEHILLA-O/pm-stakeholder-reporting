import { loginSchema } from "@/lib/api-schemas";
import { HttpError } from "@/lib/errors";
import { enforceRateLimit } from "@/lib/rate-limit";
import { fail, parseBody, readJson } from "@/lib/http";
import { log } from "@/lib/log";
import { appendAudit } from "@/lib/store";
import { authConfigured, cookieSecure, createSessionToken, safeEqual, sessionCookie } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    enforceRateLimit(request, "login");
    if (!authConfigured()) {
      throw new HttpError("No admin password is set. This demo stays read only.", 403);
    }
    const body = parseBody(loginSchema, await readJson(request));
    if (!safeEqual(body.password, process.env.ADMIN_PASSWORD || "")) {
      await appendAudit({ action: "login_failure", actor: "anonymous", detail: { ok: false } });
      log("warn", "login failed");
      throw new HttpError("That password does not match.", 401);
    }
    await appendAudit({ action: "login_success", actor: "admin", detail: { ok: true } });
    const response = Response.json({ ok: true });
    response.headers.set("Set-Cookie", sessionCookie(createSessionToken(), cookieSecure(request)));
    return response;
  } catch (error) {
    return fail(error);
  }
}
