import { outbound } from "@/lib/outbound";

export function gmailConfigured(): boolean {
  return Boolean(process.env.GMAIL_CLIENT_ID && process.env.GMAIL_CLIENT_SECRET && process.env.GMAIL_REFRESH_TOKEN);
}

export function gmailDetail(): string {
  if (!gmailConfigured()) {
    return "Gmail is not connected. Drafts stay in this app. Nothing is sent.";
  }
  return "Gmail is ready to create drafts. This app never sends mail.";
}

function toBase64Url(value: string): string {
  return Buffer.from(value, "utf8")
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function rfc822(input: { to: string[]; subject: string; body: string }): string {
  const subject = input.subject.replace(/[\r\n]+/g, " ");
  return [
    `To: ${input.to.join(", ")}`,
    `Subject: ${subject}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8",
    "",
    input.body,
  ].join("\r\n");
}

async function accessToken(): Promise<string> {
  const body = new URLSearchParams({
    client_id: process.env.GMAIL_CLIENT_ID ?? "",
    client_secret: process.env.GMAIL_CLIENT_SECRET ?? "",
    refresh_token: process.env.GMAIL_REFRESH_TOKEN ?? "",
    grant_type: "refresh_token",
  });
  const response = await outbound("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  }, { timeoutMs: 15_000, attempts: 2 });
  if (!response.ok) throw new Error(`Google could not refresh access (${response.status}).`);
  const data = (await response.json()) as { access_token?: string };
  if (!data.access_token) throw new Error("Google did not return an access token.");
  return data.access_token;
}

/** Creates a Gmail draft. There is no send method in this module. */
export async function createGmailDraft(input: { to: string[]; subject: string; body: string }): Promise<{ id: string }> {
  const token = await accessToken();
  const response = await outbound("https://gmail.googleapis.com/gmail/v1/users/me/drafts", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ message: { raw: toBase64Url(rfc822(input)) } }),
  }, { timeoutMs: 15_000, attempts: 1 });
  if (!response.ok) throw new Error(`Gmail could not create the draft (${response.status}).`);
  const data = (await response.json()) as { id?: string };
  if (!data.id) throw new Error("Gmail did not return a draft id.");
  return { id: data.id };
}
