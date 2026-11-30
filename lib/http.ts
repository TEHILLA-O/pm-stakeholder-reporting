import { ApprovalError } from "@/lib/draft-copy";

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  try {
    const value = await request.json();
    return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export function fail(error: unknown): Response {
  const message = error instanceof Error ? error.message : "Something went wrong.";
  const missing = /not in the portfolio|not in the history|no longer loaded/.test(message);
  const status = error instanceof ApprovalError ? 409 : missing ? 404 : 400;
  return Response.json({ error: message }, { status });
}
