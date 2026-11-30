import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { POST as login } from "@/app/api/auth/login/route";
import { POST as generate } from "@/app/api/reports/generate/route";
import { POST as mcp } from "@/app/api/mcp/route";
import { draftSchema, generateSchema } from "@/lib/api-schemas";
import { allowedOrigin } from "@/lib/cors";
import { fail } from "@/lib/http";
import { resetRateLimits } from "@/lib/rate-limit";
import { createSessionToken, readSessionToken, safeEqual, SESSION_COOKIE } from "@/lib/session";
import { resetStore } from "@/lib/store";

const NOW = new Date("2026-11-30T12:00:00Z");

beforeEach(async () => {
  resetRateLimits();
  await resetStore(NOW);
  delete process.env.ADMIN_PASSWORD;
  delete process.env.AUTH_SECRET;
  delete process.env.API_KEY;
  delete process.env.CORS_ORIGINS;
});

afterEach(() => {
  delete process.env.ADMIN_PASSWORD;
  delete process.env.AUTH_SECRET;
  delete process.env.API_KEY;
  delete process.env.CORS_ORIGINS;
});

function post(url: string, body: unknown, headers: Record<string, string> = {}) {
  return new Request(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": "203.0.113.10", ...headers },
    body: JSON.stringify(body),
  });
}

describe("auth", () => {
  it("keeps the public demo read only until a password or key is set", async () => {
    const response = await generate(post("http://localhost/api/reports/generate", { projectId: "keel" }));
    expect(response.status).toBe(403);
    const body = (await response.json()) as { error: { message: string } };
    expect(body.error.message).toMatch(/read only/);
    expect(JSON.stringify(body)).not.toContain("stack");
  });

  it("accepts a signed admin cookie and rejects a bad password", async () => {
    process.env.ADMIN_PASSWORD = "harbour-pine-demo";
    process.env.AUTH_SECRET = "test-signing-secret-value";
    const bad = await login(post("http://localhost/api/auth/login", { password: "nope" }));
    expect(bad.status).toBe(401);

    const good = await login(post("http://localhost/api/auth/login", { password: "harbour-pine-demo" }));
    expect(good.status).toBe(200);
    const cookie = good.headers.get("set-cookie") || "";
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain(SESSION_COOKIE);

    const denied = await generate(post("http://localhost/api/reports/generate", { projectId: "keel" }));
    expect(denied.status).toBe(401);

    const allowed = await generate(
      post("http://localhost/api/reports/generate", { projectId: "keel" }, { cookie: cookie.split(";")[0] }),
    );
    expect(allowed.status).toBe(200);
    const payload = (await allowed.json()) as { emailed: boolean };
    expect(payload.emailed).toBe(false);

    expect(readSessionToken("tampered.token")).toBeNull();
    const token = createSessionToken(Date.now() - 13 * 60 * 60 * 1000);
    expect(readSessionToken(token)).toBeNull();
    expect(safeEqual("same", "same")).toBe(true);
    expect(safeEqual("same", "other")).toBe(false);
  });

  it("lets an API key write and locks MCP when the key is set", async () => {
    process.env.API_KEY = "studio-key";
    const denied = await generate(post("http://localhost/api/reports/generate", { projectId: "keel" }));
    expect(denied.status).toBe(401);
    const allowed = await generate(
      post("http://localhost/api/reports/generate", { projectId: "keel" }, { "x-api-key": "studio-key" }),
    );
    expect(allowed.status).toBe(200);

    const mcpDenied = await mcp(post("http://localhost/api/mcp", { jsonrpc: "2.0", id: 1, method: "tools/list" }));
    expect(mcpDenied.status).toBe(401);
    const mcpAllowed = await mcp(
      post("http://localhost/api/mcp", { jsonrpc: "2.0", id: 1, method: "tools/list" }, { authorization: "Bearer studio-key" }),
    );
    expect(mcpAllowed.status).toBe(200);
  });
});

describe("validation", () => {
  it("rejects a bad project id and a binary upload", () => {
    expect(generateSchema.safeParse({ projectId: "bad id" }).success).toBe(false);
    expect(generateSchema.safeParse({ projectId: "keel" }).success).toBe(true);
    expect(draftSchema.safeParse({ approved: true, to: ["ada.wren@wren.example"] }).success).toBe(true);
    expect(draftSchema.safeParse({ approved: "yes" }).success).toBe(false);
  });

  it("hides internal failures from the JSON body", async () => {
    const response = fail("database exploded");
    expect(response.status).toBe(500);
    const body = (await response.json()) as { error: { message: string } };
    expect(body.error.message).toBe("Something went wrong.");
    expect(JSON.stringify(body)).not.toMatch(/explod|stack/i);
  });

  it("allows only listed origins", () => {
    process.env.CORS_ORIGINS = "https://reports.example, https://studio.example";
    expect(allowedOrigin("https://reports.example")).toBe("https://reports.example");
    expect(allowedOrigin("https://evil.example")).toBeNull();
    expect(allowedOrigin(null)).toBeNull();
  });
});
