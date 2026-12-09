import { HttpError } from "@/lib/errors";
import { enforceRateLimit, type RateClass } from "@/lib/rate-limit";
import { apiKeyConfigured, apiKeyMatches, authConfigured, sessionFromRequest } from "@/lib/session";

const WRITE_TOOLS = new Set(["generate_reports", "create_draft"]);

export function actorFor(request: Request): "admin" | "api_key" | "anonymous" {
  if (apiKeyMatches(request)) return "api_key";
  if (sessionFromRequest(request)) return "admin";
  return "anonymous";
}

export function canChange(request: Request): boolean {
  return apiKeyMatches(request) || Boolean(sessionFromRequest(request));
}

export function assertCanChange(request: Request): void {
  if (canChange(request)) return;
  if (!authConfigured() && !apiKeyConfigured()) {
    throw new HttpError("This site is read only. Set an admin password or an API key before changing anything.", 403);
  }
  throw new HttpError("Sign in, or send the API key, before changing anything.", 401);
}

export function guardRequest(request: Request, kind: RateClass): void {
  enforceRateLimit(request, kind);
  if (kind === "write") assertCanChange(request);
}

export function guardMcp(request: Request, tool: string | undefined): void {
  enforceRateLimit(request, WRITE_TOOLS.has(tool || "") ? "write" : "read");
  if (apiKeyConfigured()) {
    if (!apiKeyMatches(request)) throw new HttpError("This endpoint needs an API key.", 401);
    return;
  }
  if (WRITE_TOOLS.has(tool || "")) assertCanChange(request);
}
