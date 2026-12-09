import fs from "node:fs";
import path from "node:path";

import { projectsFromCsv } from "@/lib/csv";
import { reportContentSchema } from "@/lib/schema";
import { buildProjects, buildSeedReports } from "@/lib/seed";
import type { AuditEvent, DraftRecord, Project, ReportContent, ReportRecord } from "@/lib/types";

export interface SyncInput {
  projects?: unknown[];
  reports?: unknown[];
  drafts?: unknown[];
}

export interface AppStore {
  kind: "demo" | "postgres";
  reset(now: Date): Promise<void>;
  listProjects(): Promise<Project[]>;
  getProject(id: string): Promise<Project | undefined>;
  listReports(): Promise<ReportRecord[]>;
  getReport(id: string): Promise<ReportRecord | undefined>;
  listDrafts(): Promise<DraftRecord[]>;
  saveReports(reports: ReportRecord[]): Promise<void>;
  updateReport(id: string, patch: Partial<ReportRecord>): Promise<ReportRecord>;
  addDraft(draft: DraftRecord): Promise<void>;
  addProjects(projects: Project[]): Promise<void>;
  importCsvText(text: string, now?: Date): Promise<{ projects: Project[]; warnings: string[] }>;
  syncWorkspace(input: SyncInput): Promise<void>;
  appendAudit(event: Pick<AuditEvent, "action" | "actor" | "detail">): Promise<void>;
  listAudit(limit?: number): Promise<AuditEvent[]>;
  ping(): Promise<boolean>;
}

interface State {
  projects: Project[];
  reports: ReportRecord[];
  drafts: DraftRecord[];
  audit: AuditEvent[];
}

interface SavedFile {
  version: number;
  extraProjects?: Project[];
  reports?: ReportRecord[];
  drafts?: DraftRecord[];
  audit?: AuditEvent[];
}

function eventId(): string {
  return `a${crypto.randomUUID().replaceAll("-", "")}`;
}

export function createMemoryStore(file: string | null): AppStore {
  let state: State | null = null;

  function persist(): void {
    if (!file || !state) return;
    const payload: SavedFile = {
      version: 2,
      extraProjects: state.projects.filter((project) => project.source !== "mock"),
      reports: state.reports,
      drafts: state.drafts,
      audit: state.audit,
    };
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(payload));
  }

  function fresh(now: Date): State {
    const projects = buildProjects(now);
    const seeded = buildSeedReports(projects, now);
    if (file && fs.existsSync(file)) {
      try {
        const saved = JSON.parse(fs.readFileSync(file, "utf8")) as SavedFile;
        if ((saved.version === 1 || saved.version === 2) && Array.isArray(saved.reports) && Array.isArray(saved.drafts)) {
          const extras = Array.isArray(saved.extraProjects)
            ? saved.extraProjects.filter((project) => project.source === "csv" || project.source === "sheets")
            : [];
          return {
            projects: [...projects, ...extras],
            reports: saved.reports,
            drafts: saved.drafts,
            audit: Array.isArray(saved.audit) ? saved.audit : [],
          };
        }
      } catch {
        /* A damaged file should not hide the sample set. */
      }
    }
    return { projects, reports: seeded.reports, drafts: seeded.drafts, audit: [] };
  }

  function current(now = new Date()): State {
    if (!state) state = fresh(now);
    return state;
  }

  return {
    kind: "demo",
    async reset(now = new Date()) {
      if (file && fs.existsSync(file)) fs.rmSync(file);
      state = fresh(now);
    },
    async listProjects() {
      return current().projects;
    },
    async getProject(id) {
      return current().projects.find((project) => project.id === id);
    },
    async listReports() {
      return [...current().reports].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    async getReport(id) {
      return current().reports.find((report) => report.id === id);
    },
    async listDrafts() {
      return [...current().drafts].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    async saveReports(reports) {
      current().reports.unshift(...reports);
      persist();
    },
    async updateReport(id, patch) {
      const live = current();
      const index = live.reports.findIndex((report) => report.id === id);
      if (index < 0) throw new Error("That report is not in the history.");
      live.reports[index] = { ...live.reports[index], ...patch, id };
      persist();
      return live.reports[index];
    },
    async addDraft(draft) {
      current().drafts.unshift(draft);
      persist();
    },
    async addProjects(projects) {
      const live = current();
      for (const project of projects) {
        if (project.source === "mock") continue;
        const index = live.projects.findIndex((item) => item.id === project.id);
        if (index >= 0) live.projects[index] = project;
        else live.projects.push(project);
      }
      persist();
    },
    async importCsvText(text, now = new Date()) {
      const result = projectsFromCsv(text, "csv", now);
      await this.addProjects(result.projects);
      return result;
    },
    async syncWorkspace(input) {
      const live = current();
      const extras = (input.projects ?? []).flatMap((item) => {
        if (!item || typeof item !== "object") return [];
        const project = item as Project;
        if (project.source !== "csv" && project.source !== "sheets") return [];
        if (!project.id) return [];
        return [project];
      });
      await this.addProjects(extras);

      const reports = new Map(live.reports.map((report) => [report.id, report]));
      for (const item of input.reports ?? []) {
        if (!item || typeof item !== "object") continue;
        const report = item as ReportRecord;
        if (!report.id || !report.content) continue;
        const parsed = reportContentSchema.safeParse(report.content);
        if (!parsed.success) continue;
        const safe = { ...report, content: parsed.data as ReportContent };
        const existing = reports.get(report.id);
        if (!existing || existing.updatedAt <= safe.updatedAt) reports.set(report.id, safe);
      }
      live.reports = [...reports.values()];

      const drafts = new Map(live.drafts.map((draft) => [draft.id, draft]));
      for (const item of input.drafts ?? []) {
        if (!item || typeof item !== "object") continue;
        const draft = item as DraftRecord;
        if (!draft.id || draft.status !== "draft") continue;
        const existing = drafts.get(draft.id);
        if (!existing || existing.createdAt <= draft.createdAt) drafts.set(draft.id, draft);
      }
      live.drafts = [...drafts.values()];
      persist();
    },
    async appendAudit(event) {
      current().audit.unshift({
        id: eventId(),
        at: new Date().toISOString(),
        action: event.action,
        actor: event.actor,
        detail: event.detail,
      });
      current().audit = current().audit.slice(0, 200);
      persist();
    },
    async listAudit(limit = 20) {
      return current().audit.slice(0, limit);
    },
    async ping() {
      return true;
    },
  };
}
