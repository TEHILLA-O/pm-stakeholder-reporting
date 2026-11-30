import fs from "fs";
import path from "path";

import { detectProvider } from "@/lib/ai";
import { projectsFromCsv } from "@/lib/csv";
import { gmailConfigured, gmailDetail } from "@/lib/gmail";
import { reportContentSchema } from "@/lib/schema";
import { buildProjects, buildSeedReports, STUDIO } from "@/lib/seed";
import { sheetsConfigured, sheetsDetail } from "@/lib/sheets";
import type { DraftRecord, Project, ReportContent, ReportRecord, WorkspacePayload } from "@/lib/types";

interface State {
  projects: Project[];
  reports: ReportRecord[];
  drafts: DraftRecord[];
}

interface SavedFile {
  version: number;
  extraProjects: Project[];
  reports: ReportRecord[];
  drafts: DraftRecord[];
}

let state: State | null = null;

const DATA_FILE = path.join(process.cwd(), "data", "runtime.json");

function storeFile(): string | null {
  if (process.env.STORE_FILE === "memory") return null;
  return DATA_FILE;
}

function persist(): void {
  const file = storeFile();
  if (!file || !state) return;
  const payload: SavedFile = {
    version: 1,
    extraProjects: state.projects.filter((project) => project.source !== "mock"),
    reports: state.reports,
    drafts: state.drafts,
  };
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(payload));
}

function fresh(now: Date): State {
  const projects = buildProjects(now);
  const seeded = buildSeedReports(projects, now);
  const file = storeFile();
  if (file && fs.existsSync(file)) {
    try {
      const saved = JSON.parse(fs.readFileSync(file, "utf8")) as SavedFile;
      if (saved.version === 1 && Array.isArray(saved.reports) && Array.isArray(saved.drafts)) {
        const extras = Array.isArray(saved.extraProjects)
          ? saved.extraProjects.filter((project) => project.source === "csv" || project.source === "sheets")
          : [];
        return {
          projects: [...projects, ...extras],
          reports: saved.reports,
          drafts: saved.drafts,
        };
      }
    } catch {
      /* A damaged file should not hide the demo set. */
    }
  }
  return { projects, reports: seeded.reports, drafts: seeded.drafts };
}

export function resetStore(now = new Date()): State {
  const file = storeFile();
  if (file && fs.existsSync(file)) fs.rmSync(file);
  state = fresh(now);
  return state;
}

export function ensureState(now = new Date()): State {
  if (!state) state = fresh(now);
  return state;
}

export function listProjects(): Project[] {
  return ensureState().projects;
}

export function getProject(id: string): Project | undefined {
  return ensureState().projects.find((project) => project.id === id);
}

export function listReports(): ReportRecord[] {
  return [...ensureState().reports].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getReport(id: string): ReportRecord | undefined {
  return ensureState().reports.find((report) => report.id === id);
}

export function listDrafts(): DraftRecord[] {
  return [...ensureState().drafts].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function saveReports(reports: ReportRecord[]): void {
  ensureState().reports.unshift(...reports);
  persist();
}

export function updateReport(id: string, patch: Partial<ReportRecord>): ReportRecord {
  const current = ensureState();
  const index = current.reports.findIndex((report) => report.id === id);
  if (index < 0) throw new Error("That report is not in the history.");
  current.reports[index] = { ...current.reports[index], ...patch, id };
  persist();
  return current.reports[index];
}

export function addDraft(draft: DraftRecord): void {
  ensureState().drafts.unshift(draft);
  persist();
}

export function addProjects(projects: Project[]): void {
  const current = ensureState();
  for (const project of projects) {
    if (project.source === "mock") continue;
    const index = current.projects.findIndex((item) => item.id === project.id);
    if (index >= 0) current.projects[index] = project;
    else current.projects.push(project);
  }
  persist();
}

export function importCsvText(text: string, now = new Date()): { projects: Project[]; warnings: string[] } {
  const result = projectsFromCsv(text, "csv", now);
  addProjects(result.projects);
  return result;
}

export function workspacePayload(now = new Date()): WorkspacePayload {
  const current = ensureState(now);
  const ai = detectProvider();
  return {
    studio: STUDIO,
    projects: current.projects,
    reports: [...current.reports].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    drafts: [...current.drafts].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    integrations: {
      ai: { provider: ai.id, model: ai.model, detail: ai.detail },
      sheets: { mode: sheetsConfigured() ? "live" : "mock", detail: sheetsDetail() },
      gmail: { mode: gmailConfigured() ? "live" : "mock", detail: gmailDetail() },
      csv: { mode: "ready", detail: "Upload a CSV when you want to add a project to the demo set." },
    },
    generatedAt: now.toISOString(),
  };
}

export function syncWorkspace(input: {
  projects?: Project[];
  reports?: ReportRecord[];
  drafts?: DraftRecord[];
}): WorkspacePayload {
  const current = ensureState();
  const extras = (input.projects ?? []).filter((project) => project && (project.source === "csv" || project.source === "sheets"));
  addProjects(extras);

  const reports = new Map(current.reports.map((report) => [report.id, report]));
  for (const report of input.reports ?? []) {
    if (!report?.id || !report.content) continue;
    const parsed = reportContentSchema.safeParse(report.content);
    if (!parsed.success) continue;
    const safe = { ...report, content: parsed.data as ReportContent };
    const existing = reports.get(report.id);
    if (!existing || existing.updatedAt <= safe.updatedAt) reports.set(report.id, safe);
  }
  current.reports = [...reports.values()];

  const drafts = new Map(current.drafts.map((draft) => [draft.id, draft]));
  for (const draft of input.drafts ?? []) {
    if (!draft?.id || draft.status !== "draft") continue;
    const existing = drafts.get(draft.id);
    if (!existing || existing.createdAt <= draft.createdAt) drafts.set(draft.id, draft);
  }
  current.drafts = [...drafts.values()];
  persist();
  return workspacePayload();
}
