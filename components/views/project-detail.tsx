"use client";

import Link from "next/link";
import { useMemo } from "react";

import { ProgressBar, RagPill } from "@/components/bits";
import { Button } from "@/components/ui";
import { useWorkspace } from "@/components/workspace";
import { analyzeProject } from "@/lib/analysis";
import { formatDate, formatMoney, formatPercent, priorityLabel, statusLabel, taskState } from "@/lib/format";

const order = { blocked: 0, in_progress: 1, todo: 2, done: 3 };

export function ProjectDetail({ id }: { id: string }) {
  const { data } = useWorkspace();
  const project = data.projects.find((item) => item.id === id);
  const now = useMemo(() => new Date(data.generatedAt), [data.generatedAt]);
  if (!project) {
    return (
      <div>
        <h1 className="font-serif text-4xl">Project not found</h1>
        <p className="mt-2 text-muted">That engagement is not in the portfolio.</p>
      </div>
    );
  }
  const analysis = analyzeProject(project, now);
  const tasks = project.tasks.slice().sort((a, b) => order[a.status] - order[b.status]);

  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-muted">{project.client}</p>
          <h1 className="mt-1 font-serif text-4xl tracking-tight">{project.name}</h1>
          <p className="mt-3 max-w-2xl leading-relaxed">{project.summary}</p>
        </div>
        <RagPill rag={analysis.rag} />
      </header>
      <div className="flex flex-wrap gap-2">
        <Button asChild>
          <Link href={`/reporting?project=${project.id}`}>Write the three reports</Link>
        </Button>
        <Button asChild variant="quiet">
          <Link href="/projects">All projects</Link>
        </Button>
      </div>
      <p className="max-w-3xl text-sm leading-relaxed text-muted">{analysis.summary}</p>
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["Progress", formatPercent(project.progress)],
          ["On time", formatPercent(analysis.onTime)],
          ["Spend", formatMoney(project.budgetSpent)],
          ["Plan", formatMoney(project.budgetPlanned)],
        ].map(([label, value]) => (
          <article key={label} className="card">
            <p className="text-sm text-muted">{label}</p>
            <p className="mt-2 font-serif text-2xl tabular-nums">{value}</p>
          </article>
        ))}
      </section>
      <div>
        <ProgressBar value={project.progress} />
        <p className="mt-2 text-sm text-muted">
          {project.phase} · {formatDate(project.start)} to {formatDate(project.end)} · Lead {project.lead}
        </p>
      </div>
      <section className="grid gap-3 lg:grid-cols-2">
        <article className="card">
          <h2 className="font-medium">Milestones</h2>
          <ul className="mt-3 divide-y divide-line">
            {project.milestones.map((milestone) => (
              <li key={milestone.id} className="flex items-baseline justify-between gap-3 py-3 text-sm">
                <span className="font-medium">{milestone.name}</span>
                <span className="text-muted">
                  {statusLabel(milestone.status)} · {formatDate(milestone.due)}
                </span>
              </li>
            ))}
          </ul>
        </article>
        <article className="card">
          <h2 className="font-medium">Decisions and asks</h2>
          <ul className="mt-3 grid gap-3">
            {project.decisions.map((decision) => (
              <li key={decision.id} className="text-sm">
                <p className="font-medium">{decision.title}</p>
                <p className="text-muted">
                  {decision.owner} · {statusLabel(decision.status)} · {formatDate(decision.due)}
                </p>
              </li>
            ))}
            {project.clientAsks.map((ask) => (
              <li key={ask.id} className="text-sm">
                <p className="font-medium">{ask.ask}</p>
                <p className="text-muted">
                  {ask.owner} · {formatDate(ask.due)}
                </p>
              </li>
            ))}
            {project.decisions.length === 0 && project.clientAsks.length === 0 ? <li className="text-sm text-muted">Nothing is waiting on a decision.</li> : null}
          </ul>
        </article>
      </section>
      <section className="card">
        <h2 className="font-medium">Tasks</h2>
        <ul className="mt-2 divide-y divide-line">
          {tasks.map((task) => (
            <li key={task.id} className="grid gap-1 py-3 text-sm sm:grid-cols-[1fr_auto_auto_auto] sm:items-baseline sm:gap-4">
              <span className="font-medium">{task.title}</span>
              <span className="text-muted">{task.assignee}</span>
              <span className="text-muted">{priorityLabel(task.priority)}</span>
              <span className="text-muted">
                {taskState(task.status)} · {formatDate(task.due)}
              </span>
              {task.blocker ? <span className="text-bad sm:col-span-4">{task.blocker}</span> : null}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
