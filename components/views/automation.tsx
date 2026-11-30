"use client";

import { Pipeline } from "@/components/bits";
import { Button } from "@/components/ui";

export function AutomationView() {
  return (
    <div className="grid gap-6">
      <header>
        <h1 className="font-serif text-4xl tracking-tight">Automation</h1>
        <p className="mt-2 max-w-2xl text-muted">
          The same pipeline can run on Monday morning, or from a webhook. It writes the briefs. It does not create a draft and it does not send email.
        </p>
      </header>
      <Pipeline />
      <section className="card grid gap-3">
        <h2 className="font-medium">n8n workflow</h2>
        <p className="text-sm leading-relaxed text-muted">
          Import the workflow, then point Run pipeline at this app. The schedule is Monday at 08:00. The webhook path is stakeholderreporting. Leave the workflow inactive until the URL is right.
        </p>
        <div>
          <Button asChild>
            <a href="/api/n8n">Download the n8n workflow</a>
          </Button>
        </div>
      </section>
      <section className="card">
        <h2 className="font-medium">Call the pipeline</h2>
        <pre className="mt-3 overflow-auto rounded-2xl bg-sidebar p-4 text-sm leading-relaxed text-white">{`POST /api/pipeline
{"projectId":"civic"}`}</pre>
        <p className="mt-3 text-sm text-muted">Send projectId as all when you want every engagement. The reply says emailed is false.</p>
      </section>
      <section className="card">
        <h2 className="font-medium">MCP</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          POST /api/mcp speaks a small stateless MCP dialect. Tools: list projects, read a project, analyse, generate reports, list history, and create a draft. The draft tool still requires approval.
        </p>
      </section>
    </div>
  );
}
