import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { projectsFromCsv } from "@/lib/csv";
import type { AppStore, SyncInput } from "@/lib/memory-store";
import { reportContentSchema } from "@/lib/schema";
import { buildProjects, buildSeedReports } from "@/lib/seed";
import type { AuditEvent, DraftRecord, Project, ReportContent, ReportRecord } from "@/lib/types";
import postgres, { type Sql } from "postgres";

function jsonValue(value: unknown) {
  return JSON.parse(JSON.stringify(value)) as Parameters<Sql["json"]>[0];
}

function asRecord<T>(value: unknown): T {
  if (typeof value === "string") return JSON.parse(value) as T;
  return value as T;
}

function eventId(): string {
  return `a${crypto.randomUUID().replaceAll("-", "")}`;
}

let client: Sql | null = null;
let ready: Promise<void> | null = null;

export function getSql(): Sql {
  if (!client) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set.");
    const local = /localhost|127\.0\.0\.1/.test(url);
    client = postgres(url, {
      ssl: local ? false : "require",
      max: 3,
      idle_timeout: 20,
      connect_timeout: 10,
    });
  }
  return client;
}

export async function migrate(sql: Sql = getSql()): Promise<void> {
  await sql`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )
  `;
  const dir = path.join(process.cwd(), "lib", "db");
  const files = readdirSync(dir)
    .filter((file) => file.endsWith(".sql"))
    .sort();
  for (const file of files) {
    const applied = await sql`SELECT id FROM schema_migrations WHERE id = ${file}`;
    if (applied.length > 0) continue;
    const text = readFileSync(path.join(dir, file), "utf8");
    await sql.unsafe(text);
    await sql`INSERT INTO schema_migrations (id) VALUES (${file})`;
  }
}

export async function seedIfEmpty(sql: Sql = getSql(), now = new Date()): Promise<boolean> {
  const locked = await sql.begin(async (tx) => {
    await tx`SELECT pg_advisory_xact_lock(21401)`;
    const rows = await tx<{ n: number }[]>`SELECT count(*)::int AS n FROM projects`;
    if (rows[0]?.n) return false;
    const projects = buildProjects(now);
    const seeded = buildSeedReports(projects, now);
    for (const project of projects) {
      await tx`
        INSERT INTO projects (id, source, payload, updated_at)
        VALUES (${project.id}, ${project.source}, ${tx.json(jsonValue(project))}, now())
      `;
    }
    for (const report of seeded.reports) {
      await tx`
        INSERT INTO reports (id, project_id, batch_id, audience, payload, created_at, updated_at)
        VALUES (
          ${report.id},
          ${report.projectId},
          ${report.batchId},
          ${report.audience},
          ${tx.json(jsonValue(report))},
          ${report.createdAt},
          ${report.updatedAt}
        )
      `;
    }
    for (const draft of seeded.drafts) {
      await tx`
        INSERT INTO drafts (id, report_id, payload, created_at)
        VALUES (${draft.id}, ${draft.reportId}, ${tx.json(jsonValue(draft))}, ${draft.createdAt})
      `;
    }
    return true;
  });
  return locked;
}

async function ensure(): Promise<Sql> {
  const sql = getSql();
  if (!ready) {
    ready = migrate(sql)
      .then(() => seedIfEmpty(sql))
      .then(() => undefined)
      .catch((error) => {
        ready = null;
        throw error;
      });
  }
  await ready;
  return sql;
}

export function createPostgresStore(): AppStore {
  return {
    kind: "postgres",
    async reset(now = new Date()) {
      const sql = await ensure();
      await sql.begin(async (tx) => {
        await tx`DELETE FROM drafts`;
        await tx`DELETE FROM reports`;
        await tx`DELETE FROM projects`;
      });
      await seedIfEmpty(sql, now);
    },
    async listProjects() {
      const sql = await ensure();
      const rows = await sql<{ payload: Project }[]>`SELECT payload FROM projects ORDER BY id`;
      return rows.map((row) => asRecord<Project>(row.payload));
    },
    async getProject(id) {
      const sql = await ensure();
      const rows = await sql<{ payload: Project }[]>`SELECT payload FROM projects WHERE id = ${id} LIMIT 1`;
      return rows[0] ? asRecord<Project>(rows[0].payload) : undefined;
    },
    async listReports() {
      const sql = await ensure();
      const rows = await sql<{ payload: ReportRecord }[]>`SELECT payload FROM reports ORDER BY created_at DESC`;
      return rows.map((row) => asRecord<ReportRecord>(row.payload));
    },
    async getReport(id) {
      const sql = await ensure();
      const rows = await sql<{ payload: ReportRecord }[]>`SELECT payload FROM reports WHERE id = ${id} LIMIT 1`;
      return rows[0] ? asRecord<ReportRecord>(rows[0].payload) : undefined;
    },
    async listDrafts() {
      const sql = await ensure();
      const rows = await sql<{ payload: DraftRecord }[]>`SELECT payload FROM drafts ORDER BY created_at DESC`;
      return rows.map((row) => asRecord<DraftRecord>(row.payload));
    },
    async saveReports(reports) {
      const sql = await ensure();
      await sql.begin(async (tx) => {
        for (const report of reports) {
          await tx`
            INSERT INTO reports (id, project_id, batch_id, audience, payload, created_at, updated_at)
            VALUES (
              ${report.id},
              ${report.projectId},
              ${report.batchId},
              ${report.audience},
              ${tx.json(jsonValue(report))},
              ${report.createdAt},
              ${report.updatedAt}
            )
            ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = EXCLUDED.updated_at
          `;
        }
      });
    },
    async updateReport(id, patch) {
      const current = await this.getReport(id);
      if (!current) throw new Error("That report is not in the history.");
      const next = { ...current, ...patch, id };
      const sql = await ensure();
      await sql`
        UPDATE reports
        SET payload = ${sql.json(jsonValue(next))}, updated_at = ${next.updatedAt}, audience = ${next.audience}
        WHERE id = ${id}
      `;
      return next;
    },
    async addDraft(draft) {
      const sql = await ensure();
      await sql`
        INSERT INTO drafts (id, report_id, payload, created_at)
        VALUES (${draft.id}, ${draft.reportId}, ${sql.json(jsonValue(draft))}, ${draft.createdAt})
        ON CONFLICT (id) DO NOTHING
      `;
    },
    async addProjects(projects) {
      const sql = await ensure();
      await sql.begin(async (tx) => {
        for (const project of projects) {
          if (project.source === "mock") continue;
          await tx`
            INSERT INTO projects (id, source, payload, updated_at)
            VALUES (${project.id}, ${project.source}, ${tx.json(jsonValue(project))}, now())
            ON CONFLICT (id) DO UPDATE SET source = EXCLUDED.source, payload = EXCLUDED.payload, updated_at = now()
          `;
        }
      });
    },
    async importCsvText(text, now = new Date()) {
      const result = projectsFromCsv(text, "csv", now);
      await this.addProjects(result.projects);
      return result;
    },
    async syncWorkspace(input: SyncInput) {
      const extras = (input.projects ?? []).flatMap((item) => {
        if (!item || typeof item !== "object") return [];
        const project = item as Project;
        if ((project.source !== "csv" && project.source !== "sheets") || !project.id) return [];
        return [project];
      });
      await this.addProjects(extras);
      const sql = await ensure();
      for (const item of input.reports ?? []) {
        if (!item || typeof item !== "object") continue;
        const report = item as ReportRecord;
        const parsed = reportContentSchema.safeParse(report.content);
        if (!report.id || !parsed.success) continue;
        const safe = { ...report, content: parsed.data as ReportContent };
        const existing = await this.getReport(report.id);
        if (existing && existing.updatedAt > safe.updatedAt) continue;
        await sql`
          INSERT INTO reports (id, project_id, batch_id, audience, payload, created_at, updated_at)
          VALUES (
            ${safe.id},
            ${safe.projectId},
            ${safe.batchId},
            ${safe.audience},
            ${sql.json(jsonValue(safe))},
            ${safe.createdAt},
            ${safe.updatedAt}
          )
          ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = EXCLUDED.updated_at
        `;
      }
      for (const item of input.drafts ?? []) {
        if (!item || typeof item !== "object") continue;
        const draft = item as DraftRecord;
        if (!draft.id || draft.status !== "draft") continue;
        const existing = (await this.listDrafts()).find((row) => row.id === draft.id);
        if (existing && existing.createdAt > draft.createdAt) continue;
        await this.addDraft(draft);
      }
    },
    async appendAudit(event) {
      const sql = await ensure();
      const row: AuditEvent = {
        id: eventId(),
        at: new Date().toISOString(),
        action: event.action,
        actor: event.actor,
        detail: event.detail,
      };
      await sql`
        INSERT INTO audit_events (id, at, action, actor, detail)
        VALUES (${row.id}, ${row.at}, ${row.action}, ${row.actor}, ${sql.json(jsonValue(row.detail))})
      `;
    },
    async listAudit(limit = 20) {
      const sql = await ensure();
      const rows = await sql<{ id: string; at: Date | string; action: string; actor: string; detail: AuditEvent["detail"] }[]>`
        SELECT id, at, action, actor, detail FROM audit_events ORDER BY at DESC LIMIT ${limit}
      `;
      return rows.map((row) => ({
        id: row.id,
        at: row.at instanceof Date ? row.at.toISOString() : String(row.at),
        action: row.action,
        actor: row.actor,
        detail: asRecord<AuditEvent["detail"]>(row.detail),
      }));
    },
    async ping() {
      try {
        const sql = getSql();
        await sql`SELECT 1`;
        return true;
      } catch {
        return false;
      }
    },
  };
}
