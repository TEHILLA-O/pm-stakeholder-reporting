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

async function send(url: string, body?: unknown) {
  const response = await fetch(url, {
    method: body === undefined ? "GET" : "POST",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "The last action did not complete.");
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
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const local = readLocal();
        const payload = await send("/api/workspace/sync", local ?? { projects: [], reports: [], drafts: [] });
        if (!cancelled && payload.projects) setData(payload as WorkspacePayload);
      } catch (caught) {
        if (!cancelled) setError(caught instanceof Error ? caught.message : "The portfolio could not be refreshed.");
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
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
        setData(result.workspace);
        return { reports: result.reports, wordingNote: result.wordingNote };
      },
      review: async (id, content) => {
        const response = await fetch(`/api/reports/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content }),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "The review could not be saved.");
        setData(result.workspace);
        return result.report as ReportRecord;
      },
      createDraft: async (id, input) => {
        const result = await send(`/api/reports/${id}/draft`, { approved: true, ...input });
        setData(result.workspace);
        return result.draft as DraftRecord;
      },
      importCsv: async (csv) => {
        const result = await send("/api/projects/import", { csv });
        setData(result.workspace);
        return (result.warnings as string[]) ?? [];
      },
      refreshSheets: async () => {
        const result = await send("/api/integrations/sheets", {});
        setData(result.workspace);
        return (result.projects as Project[]).length;
      },
      resetDemo: async () => {
        localStorage.removeItem(KEY);
        const payload = await send("/api/workspace/reset", {});
        setData(payload);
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
