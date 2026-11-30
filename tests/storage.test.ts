import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { createMemoryStore } from "@/lib/memory-store";
import { resetStore } from "@/lib/store";

const NOW = new Date("2026-11-30T12:00:00Z");

describe("storage", () => {
  it("keeps reports and the audit log when a new demo store opens the same file", async () => {
    const file = path.join(mkdtempSync(path.join(tmpdir(), "projecthub-")), "runtime.json");
    const first = createMemoryStore(file);
    await first.reset(NOW);
    const before = await first.listReports();
    expect(before.length).toBeGreaterThan(0);
    await first.appendAudit({ action: "login_success", actor: "admin", detail: { ok: true } });

    const second = createMemoryStore(file);
    expect((await second.listReports()).map((report) => report.id).sort()).toEqual(before.map((report) => report.id).sort());
    expect((await second.listAudit()).map((event) => event.action)).toContain("login_success");
    expect((await second.ping())).toBe(true);
  });

  it("uses the in memory demo store when no database URL is set", async () => {
    await resetStore(NOW);
    const { storeKind } = await import("@/lib/store");
    expect(storeKind()).toBe("demo");
  });

  it("ships a migration that creates the durable tables", () => {
    const sql = readFileSync(new URL("../lib/db/001_init.sql", import.meta.url), "utf8");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS projects");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS reports");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS drafts");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS audit_events");
  });
});
