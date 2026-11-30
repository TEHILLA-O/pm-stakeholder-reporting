import { detectProvider } from "@/lib/ai";
import { persistenceMode } from "@/lib/access";
import { gmailConfigured } from "@/lib/gmail";
import { guardRequest } from "@/lib/guard";
import { fail } from "@/lib/http";
import { sentryConfigured } from "@/lib/sentry";
import { apiKeyConfigured, authConfigured } from "@/lib/session";
import { sheetsConfigured } from "@/lib/sheets";
import { pingStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    guardRequest(request, "read");
    const persistence = persistenceMode();
    const database = persistence === "postgres" ? ((await pingStore()) ? "up" : "down") : "skipped";
    const wording = detectProvider().id;
    const body = {
      ok: database !== "down",
      service: "projecthub",
      persistence,
      database,
      auth: authConfigured() ? "on" : "off",
      apiKey: apiKeyConfigured() ? "on" : "off",
      integrations: {
        wording,
        sheets: sheetsConfigured() ? "live" : "demo",
        gmail: gmailConfigured() ? "live" : "demo",
        sentry: sentryConfigured() ? "on" : "off",
      },
    };
    return Response.json(body, { status: body.ok ? 200 : 503 });
  } catch (error) {
    return fail(error);
  }
}
