"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

import type { DraftRecord, Project, ReportContent, ReportRecord, WorkspacePayload } from "@/lib/types";

const KEY = "projecthub.workspace.v1";

type GenerateResult = {
  reports: ReportRecord[];
  wordingNote: string;
};

type WorkspaceContextValue = {
  data: WorkspacePayload;
  ready: boolean;
  error: string | null;
  clearError: () => void;
  generate: (projectId: string) => Promise<GenerateResult>;
  review: (id: string, content: ReportContent) => Promise<ReportRecord>;
  createDraft: (id: string, input: { to: string[]; subject: string; content: ReportContent }) => Promise<DraftRecord>;
  importCsv: (csv: string) => Promise<string[]>;
  refreshSheets: () => Promise<number>;
  resetDemo: () => Promise<void>;
};

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

function errorText(data: { error?: unknown } | Record<string, unknown>): string {
  if (typeof data.error === "string" && data.error) return data.error;
  if (data.error && typeof data.error === "object" && "message" in data.error) {
    const message = (data.error as { message?: unknown }).message;
    if (typeof message === "string" && message) return message;
  }
  return "The last action did not complete.";
}

type ApiRecord = {
  error?: unknown;
  workspace?: WorkspacePayload;
  reports?: ReportRecord[];
  wordingNote?: string;
  report?: ReportRecord;
  draft?: DraftRecord;
  warnings?: string[];
  projects?: Project[];
};

async function send(url: string, body?: unknown): Promise<ApiRecord> {
  const response = await fetch(url, {
    method: body === undefined ? "GET" : "POST",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = (await response.json().catch(() => ({}))) as ApiRecord;
  if (!response.ok) throw new Error(errorText(data));
  return data;
}

function readLocal(): { projects: Project[]; reports: ReportRecord[]; drafts: DraftRecord[] } | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { projects?: Project[]; reports?: ReportRecord[]; drafts?: DraftRecord[] };
    if (!parsed || typeof parsed !== "object") return null;
    return {
      projects: parsed.projects ?? [],
      reports: parsed.reports ?? [],
      drafts: parsed.drafts ?? [],
    };
  } catch {
    return null;
  }
}

export function WorkspaceProvider({ initial, children }: { initial: WorkspacePayload; children: React.ReactNode }) {
  const [data, setData] = useState(initial);
  if (initial.access.canWrite !== data.access.canWrite) setData(initial);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (initial.access.canWrite && initial.access.persistence === "demo") {
          const local = readLocal();
          const payload = await send("/api/workspace/sync", local ?? { projects: [], reports: [], drafts: [] });
          if (!cancelled && payload.projects) setData(payload as unknown as WorkspacePayload);
        }
      } catch (caught) {
        if (!cancelled) setError(caught instanceof Error ? caught.message : "The portfolio could not be refreshed.");
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [initial.access.canWrite, initial.access.persistence]);

  useEffect(() => {
    if (!ready || data.access.persistence !== "demo") return;
    const slim = {
      projects: data.projects.filter((project) => project.source !== "mock"),
      reports: data.reports,
      drafts: data.drafts,
    };
    localStorage.setItem(KEY, JSON.stringify(slim));
  }, [data, ready]);

  const value = useMemo<WorkspaceContextValue>(() => {
    return {
      data,
      ready,
      error,
      clearError: () => setError(null),
      generate: async (projectId) => {
        const result = await send("/api/reports/generate", { projectId });
        if (result.workspace) setData(result.workspace);
        return { reports: result.reports ?? [], wordingNote: result.wordingNote ?? "" };
      },
      review: async (id, content) => {
        const response = await fetch(`/api/reports/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content }),
        });
        const result = (await response.json()) as { error?: unknown; workspace: WorkspacePayload; report: ReportRecord } & Record<string, unknown>;
        if (!response.ok) throw new Error(errorText(result));
        if (result.workspace) setData(result.workspace);
        return result.report as ReportRecord;
      },
      createDraft: async (id, input) => {
        const result = await send(`/api/reports/${id}/draft`, { approved: true, ...input });
        if (result.workspace) setData(result.workspace);
        return result.draft as DraftRecord;
      },
      importCsv: async (csv) => {
        const result = await send("/api/projects/import", { csv });
        if (result.workspace) setData(result.workspace);
        return (result.warnings as string[]) ?? [];
      },
      refreshSheets: async () => {
        const result = await send("/api/integrations/sheets", {});
        if (result.workspace) setData(result.workspace);
        return (result.projects as Project[]).length;
      },
      resetDemo: async () => {
        localStorage.removeItem(KEY);
        const payload = await send("/api/workspace/reset", {});
        setData(payload as unknown as WorkspacePayload);
      },
    };
  }, [data, ready, error]);

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error("Workspace is missing.");
  return value;
}
