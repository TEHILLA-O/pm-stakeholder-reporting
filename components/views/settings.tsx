"use client";

import { useState } from "react";

import { Button, ConfirmDialog } from "@/components/ui";
import { useWorkspace } from "@/components/workspace";
import { formatStamp, providerLabel } from "@/lib/format";

function auditLabel(action: string): string {
  const labels: Record<string, string> = {
    login_success: "Sign in",
    login_failure: "Sign in failed",
    logout: "Sign out",
    report_generate: "Reports written",
    report_review: "Review saved",
    draft_create: "Draft created",
    csv_import: "CSV imported",
    sheets_refresh: "Sheet refreshed",
    workspace_reset: "Sample set restored",
    workspace_sync: "Browser copy merged",
    generate_reports: "Reports written",
    create_draft: "Draft created",
  };
  return labels[action] || "Recorded action";
}

export function SettingsView() {
  const { data, resetDemo } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const ai = data.integrations.ai;

  return (
    <div className="grid gap-6">
      <header>
        <h1 className="font-serif text-4xl tracking-tight">Settings</h1>
        <p className="mt-2 max-w-2xl text-muted">
          This studio is {data.studio.name}. {data.studio.pm} is the {data.studio.role.toLowerCase()}.
          {data.access.canWrite
            ? " You are signed in as the admin."
            : data.access.auth === "on"
              ? " Sign in to change anything."
              : " The site is read only until an admin password is set."}
        </p>
      </header>
      <section className="card">
        <h2 className="font-medium">Wording</h2>
        <p className="mt-2 text-sm leading-relaxed">{ai.detail}</p>
        <p className="mt-2 text-sm text-muted">
          Provider: {providerLabel(ai.provider)}
          {ai.model ? ` · Model ${ai.model.replace(/-/g, " ")}` : ""}
        </p>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Status, lists, and figures always come from the project record. A model may only rewrite the sentences, and a reply that fails the schema is discarded.
        </p>
      </section>
      <section className="grid gap-3 md:grid-cols-3">
        {[
          ["Executives", "One paragraph, a status, and the decisions needed."],
          ["Clients", "Progress, the next milestones, and what we need from you."],
          ["Team", "Tasks, blockers, and the priorities for the week."],
        ].map(([title, copy]) => (
          <article key={title} className="card">
            <h2 className="font-serif text-2xl">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{copy}</p>
          </article>
        ))}
      </section>
      <section className="card">
        <h2 className="font-medium">Where the data lives</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          {data.access.persistence === "postgres"
            ? "Projects, reports, drafts, and the audit log are stored in Postgres. A new server start keeps them."
            : "This copy uses the memory store. Set a database URL when you want the same data to survive a cold start."}
        </p>
      </section>
      <section className="card">
        <h2 className="font-medium">Audit log</h2>
        {data.audit.length === 0 ? (
          <p className="mt-2 text-sm text-muted">
            {data.access.canWrite
              ? "No sensitive actions yet."
              : data.access.auth === "on"
                ? "Sign in to see sign ins, imports, report writes, and drafts."
                : "The audit log starts after an admin password is set."}
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-line text-sm">
            {data.audit.map((event) => (
              <li key={event.id} className="flex flex-wrap items-baseline justify-between gap-2 py-2">
                <span>{auditLabel(event.action)}</span>
                <span className="text-muted">{formatStamp(event.at)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="card">
        <h2 className="font-medium">Restore the sample set</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">This clears imported projects, generated reports, and drafts on this server. The audit log stays.</p>
        <Button className="mt-4" variant="quiet" onClick={() => setOpen(true)} disabled={!data.access.canWrite}>
          Restore the sample set
        </Button>
        {message ? <p className="mt-3 text-sm text-good">{message}</p> : null}
        {error ? <p className="mt-3 text-sm text-bad">{error}</p> : null}
      </section>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Restore the sample set?"
        body="Imported projects, new reports, and drafts will be cleared. The original Harbour and Pine portfolio comes back."
        confirmLabel="Restore"
        onConfirm={() => {
          resetDemo()
            .then(() => setMessage("The sample set is restored."))
            .catch((caught: unknown) => setError(caught instanceof Error ? caught.message : "The sample set could not be restored."));
        }}
      />
    </div>
  );
}
