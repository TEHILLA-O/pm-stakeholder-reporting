"use client";

import * as Tabs from "@radix-ui/react-tabs";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

import { RagPill } from "@/components/bits";
import { ReportDocument } from "@/components/report-document";
import { Button } from "@/components/ui";
import { useWorkspace } from "@/components/workspace";
import { analyzeProject } from "@/lib/analysis";
import { audienceLabel, providerLabel } from "@/lib/format";
import type { Audience } from "@/lib/types";

export function ReportingView() {
  const params = useSearchParams();
  const { data, generate } = useWorkspace();
  const now = useMemo(() => new Date(data.generatedAt), [data.generatedAt]);
  const ranked = data.projects
    .map((project) => ({ project, rag: analyzeProject(project, now).rag }))
    .sort((a, b) => Number(b.rag === "red") - Number(a.rag === "red") || Number(b.rag === "amber") - Number(a.rag === "amber"));
  const requested = params.get("project");
  const [projectId, setProjectId] = useState(requested || ranked[0]?.project.id || "");
  const [seenRequest, setSeenRequest] = useState(requested);
  if (requested !== seenRequest) {
    setSeenRequest(requested);
    if (requested && data.projects.some((project) => project.id === requested)) setProjectId(requested);
  }
  const [audience, setAudience] = useState<Audience>("executive");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const project = data.projects.find((item) => item.id === projectId) ?? data.projects[0];
  const analysis = project ? analyzeProject(project, now) : null;
  const latestBatch = useMemo(() => {
    if (!project) return [];
    const mine = data.reports.filter((report) => report.projectId === project.id);
    if (mine.length === 0) return [];
    return mine.filter((report) => report.batchId === mine[0].batchId);
  }, [data.reports, project]);
  const selected = latestBatch.find((report) => report.audience === audience) ?? latestBatch[0];

  async function onGenerate() {
    if (!project) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const result = await generate(project.id);
      setNotice(result.wordingNote);
      setAudience("executive");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The reports could not be written.");
    } finally {
      setBusy(false);
    }
  }

  if (!project || !analysis) return <p>No project is loaded.</p>;

  return (
    <div className="grid gap-6">
      <header>
        <h1 className="font-serif text-4xl tracking-tight">Stakeholder reporting</h1>
        <p className="mt-2 max-w-2xl text-muted">Choose an engagement. The status is calculated from the record, then the three briefs are written for review.</p>
      </header>
      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <ul className="grid content-start gap-2">
          {ranked.map(({ project: item, rag }) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => {
                  setProjectId(item.id);
                  setNotice(null);
                }}
                className={`press w-full rounded-2xl border px-3 py-3 text-left ${item.id === project.id ? "border-teal bg-mist" : "border-line bg-white"}`}
                aria-pressed={item.id === project.id}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="font-medium">{item.name}</span>
                  <RagPill rag={rag} />
                </span>
                <span className="mt-1 block text-sm text-muted">{item.client}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="grid gap-4">
          <section className="card">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-serif text-3xl">{project.name}</h2>
                <p className="mt-1 text-sm text-muted">{project.client}</p>
              </div>
              <RagPill rag={analysis.rag} />
            </div>
            <p className="mt-4 leading-relaxed">{analysis.summary}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {analysis.signals.map((signal) => (
                <span key={signal} className="rounded-full bg-paper px-2.5 py-1 text-xs">
                  {signal}
                </span>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Button onClick={onGenerate} disabled={busy || !data.access.canWrite}>
                {busy ? <span className="spinner" aria-hidden /> : null}
                {busy ? "Writing the three reports" : "Write the three reports"}
              </Button>
              {!data.access.canWrite ? (
                <p className="text-sm text-muted">
                  {data.access.auth === "on" ? "Sign in before writing these briefs." : "Writing is off while the site is read only."}
                </p>
              ) : null}
              <p className="text-sm text-muted" role="status">
                {notice}
              </p>
            </div>
            {error ? (
              <p className="mt-3 text-sm text-bad" role="alert">
                {error}
              </p>
            ) : null}
          </section>

          {latestBatch.length === 0 ? (
            <section className="card">
              <h2 className="font-medium">No brief yet</h2>
              <p className="mt-2 text-sm text-muted">Write the three reports when you are ready. Nothing is emailed.</p>
            </section>
          ) : (
            <section className="card">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-medium">Latest briefs</h2>
                <p className="text-sm text-muted">
                  Wording by {providerLabel(latestBatch[0].wording)}. {latestBatch[0].wordingNote}
                </p>
              </div>
              <Tabs.Root value={selected?.audience ?? "executive"} onValueChange={(value) => setAudience(value as Audience)} className="mt-4">
                <Tabs.List className="flex flex-wrap gap-2" aria-label="Audience">
                  {(["executive", "client", "team"] as Audience[]).map((item) => (
                    <Tabs.Trigger key={item} value={item} className="press h-10 rounded-full border border-line bg-white px-3 text-sm data-[state=active]:border-teal data-[state=active]:bg-mist">
                      {audienceLabel(item)}
                    </Tabs.Trigger>
                  ))}
                </Tabs.List>
                {latestBatch.map((report) => (
                  <Tabs.Content key={report.id} value={report.audience} className="mt-4">
                    <div className="sheet">
                      <ReportDocument project={project} content={report.content} now={now} />
                    </div>
                    <div className="mt-4">
                      <Button asChild>
                        <Link href={`/reports/${report.id}`}>Review and edit</Link>
                      </Button>
                    </div>
                  </Tabs.Content>
                ))}
              </Tabs.Root>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
