"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { AudiencePill, StatusPill } from "@/components/bits";
import { SelectField } from "@/components/ui";
import { useWorkspace } from "@/components/workspace";
import { formatStamp, providerLabel } from "@/lib/format";
import type { Audience } from "@/lib/types";

export function ReportsView() {
  const { data } = useWorkspace();
  const [audience, setAudience] = useState("all");
  const [projectId, setProjectId] = useState("all");
  const groups = useMemo(() => {
    const filtered = data.reports.filter((report) => {
      const audienceOk = audience === "all" || report.audience === audience;
      const projectOk = projectId === "all" || report.projectId === projectId;
      return audienceOk && projectOk;
    });
    const map = new Map<string, typeof filtered>();
    for (const report of filtered) {
      const bucket = map.get(report.batchId) ?? [];
      bucket.push(report);
      map.set(report.batchId, bucket);
    }
    return [...map.entries()];
  }, [data.reports, audience, projectId]);

  return (
    <div className="grid gap-6">
      <header>
        <h1 className="font-serif text-4xl tracking-tight">Reports</h1>
        <p className="mt-2 max-w-2xl text-muted">Every brief stays here after it is written. A draft is created only after a person approves it, and it is never sent from this app.</p>
      </header>
      <div className="flex flex-wrap gap-3">
        <SelectField
          label="Audience"
          value={audience}
          onChange={setAudience}
          options={[
            { value: "all", label: "All audiences" },
            { value: "executive", label: "Executive" },
            { value: "client", label: "Client" },
            { value: "team", label: "Team" },
          ]}
        />
        <SelectField
          label="Project"
          value={projectId}
          onChange={setProjectId}
          options={[{ value: "all", label: "All projects" }, ...data.projects.map((project) => ({ value: project.id, label: project.name }))]}
        />
      </div>
      {groups.length === 0 ? (
        <p className="text-sm text-muted">No brief matches that filter.</p>
      ) : (
        <ul className="grid gap-3">
          {groups.map(([batchId, reports]) => (
            <li key={batchId} className="card">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-serif text-2xl">{reports[0].projectName}</h2>
                <p className="text-sm text-muted">{formatStamp(reports[0].createdAt)}</p>
              </div>
              <p className="mt-1 text-sm text-muted">{reports[0].client}</p>
              <ul className="mt-4 grid gap-2">
                {reports
                  .slice()
                  .sort((a, b) => a.audience.localeCompare(b.audience))
                  .map((report) => (
                    <li key={report.id}>
                      <Link href={`/reports/${report.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line px-3 py-3">
                        <span className="flex flex-wrap items-center gap-2">
                          <AudiencePill audience={report.audience as Audience} />
                          <span className="text-sm text-muted">{providerLabel(report.wording)}</span>
                        </span>
                        <StatusPill status={report.status} />
                      </Link>
                    </li>
                  ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
