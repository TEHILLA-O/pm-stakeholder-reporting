import { enforceRateLimit } from "@/lib/rate-limit";
import { fail } from "@/lib/http";
import { appendAudit } from "@/lib/store";
import { clearSessionCookie, cookieSecure, sessionFromRequest } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    enforceRateLimit(request, "write");
    if (sessionFromRequest(request)) {
      await appendAudit({ action: "logout", actor: "admin", detail: { ok: true } });
    }
    const response = Response.json({ ok: true });
    response.headers.set("Set-Cookie", clearSessionCookie(cookieSecure(request)));
    return response;
  } catch (error) {
    return fail(error);
  }
}
