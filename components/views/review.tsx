"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

import { StatusPill } from "@/components/bits";
import { ReportEditor } from "@/components/editor";
import { ReportDocument } from "@/components/report-document";
import { Button } from "@/components/ui";
import { useWorkspace } from "@/components/workspace";
import { buildEmailBody, defaultRecipients, draftSubject } from "@/lib/draft-copy";
import { formatStamp, providerLabel } from "@/lib/format";
import type { ReportContent } from "@/lib/types";

export function ReviewView({ id }: { id: string }) {
  const { data, ready, review, createDraft } = useWorkspace();
  const canWrite = data.access.canWrite;
  const report = data.reports.find((item) => item.id === id);
  const project = data.projects.find((item) => item.id === report?.projectId);
  const now = useMemo(() => new Date(data.generatedAt), [data.generatedAt]);
  const [content, setContent] = useState<ReportContent | null>(report?.content ?? null);
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("");
  const [busy, setBusy] = useState<"save" | "draft" | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const loaded = useRef<string | null>(null);

  useEffect(() => {
    if (!report || !project) return;
    if (loaded.current === report.id) return;
    loaded.current = report.id;
    setContent(report.content);
    setTo(defaultRecipients(project, report.audience).join(", "));
    setSubject(draftSubject(project, report.audience));
  }, [report, project]);

  if (!ready) return <p>Loading the brief.</p>;
  if (!report || !project || !content) {
    return (
      <div>
        <h1 className="font-serif text-4xl">Brief not found</h1>
        <p className="mt-2 text-muted">That report is not in the history.</p>
        <Link href="/reports" className="mt-4 inline-block text-sm text-teal-deep">
          Back to history
        </Link>
      </div>
    );
  }

  const dirty = JSON.stringify(content) !== JSON.stringify(report.content);
  const drafts = data.drafts.filter((draft) => draft.reportId === report.id);
  const email = buildEmailBody(project, content, now);

  async function onSave() {
    if (!content) return;
    setBusy("save");
    setError(null);
    setMessage(null);
    try {
      const saved = await review(report!.id, content);
      setContent(saved.content);
      setMessage("Review saved.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The review could not be saved.");
    } finally {
      setBusy(null);
    }
  }

  async function onDraft(event: React.FormEvent) {
    event.preventDefault();
    if (!content) return;
    const recipients = to.split(/[,;]/).map((item) => item.trim()).filter(Boolean);
    if (recipients.length === 0 || recipients.some((item) => !item.includes("@"))) {
      setError("Add a real email address for each recipient.");
      return;
    }
    setBusy("draft");
    setError(null);
    setMessage(null);
    try {
      const draft = await createDraft(report!.id, { to: recipients, subject, content });
      setMessage(draft.channel === "gmail" ? "Draft saved in Gmail. Nothing was sent." : "Draft saved in this app. Nothing was sent.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The draft could not be created.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/reports" className="text-sm text-teal-deep">
            All reports
          </Link>
          <h1 className="mt-2 font-serif text-4xl tracking-tight">
            {project.name} {content.audience === "executive" ? "executive brief" : content.audience === "client" ? "client update" : "team brief"}
          </h1>
          <p className="mt-2 text-sm text-muted">
            {formatStamp(report.createdAt)} · Wording by {providerLabel(report.wording)}
          </p>
        </div>
        <StatusPill status={report.status} />
      </header>
      <p className="text-sm text-muted">{report.wordingNote}</p>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className="sheet">
          <ReportDocument project={project} content={content} now={now} />
        </section>
        <section className="card">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-medium">Edit</h2>
            {dirty ? <span className="text-xs text-amber">Unsaved edits</span> : null}
          </div>
          <ReportEditor content={content} onChange={setContent} />
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="quiet" onClick={onSave} disabled={busy !== null || !canWrite}>
              {busy === "save" ? "Saving" : "Save review"}
            </Button>
            <Button asChild variant="quiet">
              <Link href={`/reports/${report.id}/print`}>Open printable view</Link>
            </Button>
            <Button asChild variant="quiet">
              <a href={`/api/reports/${report.id}/pdf`}>Download the PDF</a>
            </Button>
          </div>
        </section>
      </div>

      <section className="card">
        <h2 className="font-medium">Email distribution</h2>
        <p className="mt-2 text-sm text-muted">This creates a draft only. Nothing is sent. Open Gmail when you are ready to send it yourself.</p>
        <form className="mt-4 grid gap-3" onSubmit={onDraft}>
          <label className="grid gap-1.5 text-sm">
            <span className="text-muted">Recipients</span>
            <input className="field" value={to} onChange={(event) => setTo(event.target.value)} autoComplete="off" />
          </label>
          <label className="grid gap-1.5 text-sm">
            <span className="text-muted">Subject</span>
            <input className="field" value={subject} onChange={(event) => setSubject(event.target.value)} />
          </label>
          <label className="grid gap-1.5 text-sm">
            <span className="text-muted">Email wording</span>
            <pre className="field max-h-64 overflow-auto whitespace-pre-wrap font-sans text-sm leading-relaxed">{email}</pre>
          </label>
          <Button type="submit" disabled={busy !== null || !canWrite}>
            {busy === "draft" ? "Creating the draft" : "Approve and create draft"}
          </Button>
        </form>
        {message ? (
          <p className="mt-3 text-sm text-good" role="status">
            {message}
          </p>
        ) : null}
        {error ? (
          <p className="mt-3 text-sm text-bad" role="alert">
            {error}
          </p>
        ) : null}
        {drafts.length > 0 ? (
          <ul className="mt-5 grid gap-3">
            {drafts.map((draft) => (
              <li key={draft.id} className="rounded-2xl bg-paper px-4 py-3 text-sm">
                <p className="font-medium">{draft.subject}</p>
                <p className="mt-1 text-muted">
                  {draft.to.join(", ")} · {draft.channel === "gmail" ? "In Gmail" : "In this app"} · {formatStamp(draft.createdAt)}
                </p>
                {draft.channel === "gmail" ? (
                  <a className="mt-2 inline-block text-teal-deep" href="https://mail.google.com/mail/u/0/#drafts">
                    Open Gmail drafts
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  );
}
