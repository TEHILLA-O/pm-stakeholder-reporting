"use client";

import { useState } from "react";

import { Button, ConfirmDialog } from "@/components/ui";
import { useWorkspace } from "@/components/workspace";
import { providerLabel } from "@/lib/format";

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
          This demo speaks as {data.studio.pm}, {data.studio.role.toLowerCase()} at {data.studio.name}. There is no sign in.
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
        <h2 className="font-medium">Restore the demo set</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">This clears imported projects, generated reports, and drafts in this browser and on this server.</p>
        <Button className="mt-4" variant="quiet" onClick={() => setOpen(true)}>
          Restore the demo set
        </Button>
        {message ? <p className="mt-3 text-sm text-good">{message}</p> : null}
        {error ? <p className="mt-3 text-sm text-bad">{error}</p> : null}
      </section>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Restore the demo set?"
        body="Imported projects, new reports, and drafts will be cleared. The original Harbour and Pine portfolio comes back."
        confirmLabel="Restore"
        onConfirm={() => {
          resetDemo()
            .then(() => setMessage("The demo set is restored."))
            .catch((caught: unknown) => setError(caught instanceof Error ? caught.message : "The demo set could not be restored."));
        }}
      />
    </div>
  );
}
