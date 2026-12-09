"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

import { ProgressBar, RagPill } from "@/components/bits";
import { useWorkspace } from "@/components/workspace";
import { analyzeProject } from "@/lib/analysis";
import { formatDate } from "@/lib/format";
import type { Rag } from "@/lib/types";

const FILTERS: { id: "all" | Rag; label: string }[] = [
  { id: "all", label: "All" },
  { id: "green", label: "On track" },
  { id: "amber", label: "At risk" },
  { id: "red", label: "Off track" },
];

export function ProjectsView() {
  const params = useSearchParams();
  const { data } = useWorkspace();
  const now = useMemo(() => new Date(data.generatedAt), [data.generatedAt]);
  const urlQuery = params.get("q") ?? "";
  const [query, setQuery] = useState(urlQuery);
  const [seenQuery, setSeenQuery] = useState(urlQuery);
  if (urlQuery !== seenQuery) {
    setSeenQuery(urlQuery);
    setQuery(urlQuery);
  }
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");
  const q = query.trim().toLowerCase();

  const rows = data.projects
    .map((project) => ({ project, analysis: analyzeProject(project, now) }))
    .filter(({ project, analysis }) => {
      const matchesFilter = filter === "all" || analysis.rag === filter;
      const matchesQuery = !q || project.name.toLowerCase().includes(q) || project.client.toLowerCase().includes(q);
      return matchesFilter && matchesQuery;
    });

  return (
    <div className="grid gap-6">
      <header>
        <h1 className="font-serif text-4xl tracking-tight">Projects</h1>
        <p className="mt-2 max-w-xl text-muted">The sample set, plus anything you import from a CSV or a sheet.</p>
      </header>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="grid gap-1 text-sm sm:min-w-72">
          <span className="sr-only">Search projects</span>
          <input className="field rounded-full" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name or client" />
        </label>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={filter === item.id}
              className={`press h-10 rounded-full px-3 text-sm ${filter === item.id ? "bg-sidebar text-white" : "border border-line bg-white"}`}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-muted">No engagement matches that search.</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {rows.map(({ project, analysis }) => {
            const next = project.milestones.find((milestone) => milestone.status !== "done");
            return (
              <li key={project.id}>
                <Link href={`/projects/${project.id}`} className="card card-link press block h-full">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-serif text-2xl leading-none">{project.name}</h2>
                      <p className="mt-2 text-sm text-muted">{project.client}</p>
                    </div>
                    <RagPill rag={analysis.rag} />
                  </div>
                  <p className="mt-4 text-sm leading-relaxed">{project.summary}</p>
                  <div className="mt-4">
                    <div className="mb-1 flex justify-between text-xs text-muted">
                      <span>{project.phase}</span>
                      <span className="tabular-nums">{project.progress}%</span>
                    </div>
                    <ProgressBar value={project.progress} />
                  </div>
                  <p className="mt-4 text-sm text-muted">
                    {next ? `Next: ${next.name} · ${formatDate(next.due)}` : "No open milestone"} · Lead {project.lead}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
