import path from "node:path";

import { accessState } from "@/lib/access";
import { detectProvider } from "@/lib/ai";
import { gmailConfigured, gmailDetail } from "@/lib/gmail";
import type { AppStore, SyncInput } from "@/lib/memory-store";
import { createMemoryStore } from "@/lib/memory-store";
import { STUDIO } from "@/lib/seed";
import { readCookie, readSessionToken, SESSION_COOKIE } from "@/lib/session";
import { sheetsConfigured, sheetsDetail } from "@/lib/sheets";
import type { DraftRecord, Project, ReportRecord, WorkspacePayload } from "@/lib/types";

const DATA_FILE = path.join(process.cwd(), "data", "runtime.json");

let memory: AppStore | null = null;
let postgresStore: Promise<AppStore> | null = null;

export function storeKind(): "demo" | "postgres" {
  if (process.env.STORE_FILE === "memory" || !process.env.DATABASE_URL) return "demo";
  return "postgres";
}

export async function getStore(): Promise<AppStore> {
  if (storeKind() === "demo") {
    if (!memory) {
      const file = process.env.STORE_FILE === "memory" ? null : DATA_FILE;
      memory = createMemoryStore(file);
    }
    return memory;
  }
  if (!postgresStore) {
    postgresStore = import("@/lib/db/postgres")
      .then((mod) => mod.createPostgresStore())
      .catch((error) => {
        postgresStore = null;
        throw error;
      });
  }
  return postgresStore;
}

export async function resetStore(now = new Date()): Promise<void> {
  await (await getStore()).reset(now);
}

export async function listProjects(): Promise<Project[]> {
  return (await getStore()).listProjects();
}

export async function getProject(id: string): Promise<Project | undefined> {
  return (await getStore()).getProject(id);
}

export async function listReports(): Promise<ReportRecord[]> {
  return (await getStore()).listReports();
}

export async function getReport(id: string): Promise<ReportRecord | undefined> {
  return (await getStore()).getReport(id);
}

export async function listDrafts(): Promise<DraftRecord[]> {
  return (await getStore()).listDrafts();
}

export async function saveReports(reports: ReportRecord[]): Promise<void> {
  await (await getStore()).saveReports(reports);
}

export async function updateReport(id: string, patch: Partial<ReportRecord>): Promise<ReportRecord> {
  return (await getStore()).updateReport(id, patch);
}

export async function addDraft(draft: DraftRecord): Promise<void> {
  await (await getStore()).addDraft(draft);
}

export async function addProjects(projects: Project[]): Promise<void> {
  await (await getStore()).addProjects(projects);
}

export async function importCsvText(text: string, now = new Date()) {
  return (await getStore()).importCsvText(text, now);
}

export async function syncWorkspace(input: SyncInput): Promise<void> {
  await (await getStore()).syncWorkspace(input);
}

export async function appendAudit(event: { action: string; actor: string; detail: Record<string, string | number | boolean | null> }): Promise<void> {
  await (await getStore()).appendAudit(event);
}

export async function listAudit(limit = 20) {
  return (await getStore()).listAudit(limit);
}

export async function pingStore(): Promise<boolean> {
  return (await getStore()).ping();
}

async function signedInFromCookies(): Promise<boolean> {
  try {
    const { cookies } = await import("next/headers");
    const jar = await cookies();
    return Boolean(readSessionToken(jar.get(SESSION_COOKIE)?.value));
  } catch {
    return false;
  }
}

export async function workspacePayload(now = new Date(), signedIn?: boolean): Promise<WorkspacePayload> {
  const store = await getStore();
  const session = typeof signedIn === "boolean" ? signedIn : await signedInFromCookies();
  const ai = detectProvider();
  const [projects, reports, drafts, audit] = await Promise.all([
    store.listProjects(),
    store.listReports(),
    store.listDrafts(),
    session ? store.listAudit(20) : Promise.resolve([]),
  ]);
  return {
    studio: STUDIO,
    projects,
    reports,
    drafts,
    audit,
    access: accessState(session),
    integrations: {
      ai: { provider: ai.id, model: ai.model, detail: ai.detail },
      sheets: { mode: sheetsConfigured() ? "live" : "mock", detail: sheetsDetail() },
      gmail: { mode: gmailConfigured() ? "live" : "mock", detail: gmailDetail() },
      csv: { mode: "ready", detail: "Upload a CSV when you want to add a project." },
    },
    generatedAt: now.toISOString(),
  };
}

export function sessionFromCookieHeader(header: string | null) {
  return readSessionToken(readCookie(header, SESSION_COOKIE));
}
