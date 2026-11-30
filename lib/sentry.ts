import { outbound } from "@/lib/outbound";

export function sentryConfigured(): boolean {
  return Boolean(process.env.SENTRY_DSN);
}

export async function reportException(error: unknown): Promise<void> {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return;
  try {
    const url = new URL(dsn);
    const key = url.username;
    const project = url.pathname.replaceAll("/", "");
    if (!key || !project) return;
    const endpoint = `${url.protocol}//${url.host}/api/${project}/envelope/?sentry_key=${encodeURIComponent(key)}`;
    const eventId = crypto.randomUUID().replaceAll("-", "");
    const message = error instanceof Error ? error.message : "Server error";
    const header = JSON.stringify({ event_id: eventId, dsn, sent_at: new Date().toISOString() });
    const item = JSON.stringify({ type: "event" });
    const payload = JSON.stringify({
      event_id: eventId,
      platform: "node",
      level: "error",
      message,
      exception: { values: [{ type: error instanceof Error ? error.name : "Error", value: message }] },
    });
    await outbound(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/x-sentry-envelope" },
      body: `${header}\n${item}\n${payload}`,
    }, { timeoutMs: 3000, attempts: 1 });
  } catch {
    /* A monitoring failure must not change the response. */
  }
}
