import { ZodError, type ZodType } from "zod";

import { HttpError, publicMessage } from "@/lib/errors";
import { log } from "@/lib/log";
import { reportException } from "@/lib/sentry";

const MAX_BODY = 1_000_000;

export async function readJson(request: Request): Promise<unknown> {
  const length = Number(request.headers.get("content-length") || 0);
  if (Number.isFinite(length) && length > MAX_BODY) {
    throw new HttpError("That upload is too large.", 413);
  }
  const type = request.headers.get("content-type") || "";
  if (type && !type.includes("application/json")) {
    throw new HttpError("Send a JSON body.", 415);
  }
  try {
    return await request.json();
  } catch {
    throw new HttpError("The body was not valid JSON.", 400);
  }
}

export function parseBody<T>(schema: ZodType<T>, value: unknown): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    log("info", "validation failed", { issues: parsed.error.issues.length });
    throw new ZodError(parsed.error.issues);
  }
  return parsed.data;
}

export function fail(error: unknown): Response {
  const known = publicMessage(error);
  const status = known.status >= 500 ? 500 : known.status;
  const message = status >= 500 ? "Something went wrong." : known.message;
  if (status >= 500) {
    log("error", "request failed", { status, name: error instanceof Error ? error.name : "Error" });
    void reportException(error);
  }
  return Response.json({ error: { message } }, { status });
}
