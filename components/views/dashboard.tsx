"use client";

import Link from "next/link";
import { useMemo } from "react";

import { Delta, Pipeline, RagPill } from "@/components/bits";
import { Donut, LineChart, SourceBars } from "@/components/charts";
import { Hint } from "@/components/ui";
import { useWorkspace } from "@/components/workspace";
import { analyzeProject } from "@/lib/analysis";
import { audienceLabel, formatLong, formatPercent, formatStamp, greeting } from "@/lib/format";
import { portfolio, portfolioSeries, sourceMix, taskMix, weekLabels } from "@/lib/metrics";

export function Dashboard() {
  const { data } = useWorkspace();
  const now = useMemo(() => new Date(data.generatedAt), [data.generatedAt]);
  const view = portfolio(data.projects, now);
  const mix = taskMix(data.projects);
  const series = portfolioSeries(data.projects);
  const labels = weekLabels(now);
  const sources = sourceMix(data.projects);
  const attention = data.projects
    .map((project) => ({ project, analysis: analyzeProject(project, now) }))
    .filter((item) => item.analysis.rag !== "green")
    .sort((a, b) => (a.analysis.rag === "red" ? -1 : 1) - (b.analysis.rag === "red" ? -1 : 1));

  const cards = [
    {
      label: "Project progress",
      value: formatPercent(view.current.progress),
      hint: "Average completion across the portfolio.",
      delta: <Delta current={view.current.progress} prior={view.prior.progress} unit="points" />,
    },
    {
      label: "Tasks done",
      value: `${view.current.tasksDone} of ${view.current.tasksTotal}`,
      hint: "Tasks marked done, out of every task on the record.",
      delta: <Delta current={view.current.tasksDone} prior={view.prior.tasksDone} unit="tasks" />,
    },
    {
      label: "On time",
      value: formatPercent(view.current.onTime),
      hint: "Tasks and milestones that are done, or not yet due.",
      delta: <Delta current={view.current.onTime} prior={view.prior.onTime} unit="points" />,
    },
    {
      label: "Budget use",
      value: formatPercent(view.current.budget),
      hint: "Spend divided by the planned budget.",
      delta: <Delta current={view.current.budget} prior={view.prior.budget} unit="points" />,
    },
  ];

  return (
    <div className="grid gap-6">
      <header>
        <p className="text-sm text-muted">{formatLong(now)}</p>
        <h1 className="mt-2 font-serif text-4xl tracking-tight sm:text-5xl">
          {greeting(now)}, Nora
        </h1>
        <p className="mt-3 max-w-xl text-muted">
          {data.projects.length} live {data.projects.length === 1 ? "engagement" : "engagements"} at Harbour and Pine. Write the brief once, then shape it for each audience.
        </p>
      </header>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((card, index) => (
          <article key={card.label} className="card rise" style={{ animationDelay: `${index * 50}ms` }}>
            <Hint label={card.hint}>
              <button type="button" className="text-left text-sm text-muted">
                {card.label}
              </button>
            </Hint>
            <p className="mt-3 font-serif text-3xl tabular-nums tracking-tight">{card.value}</p>
            {card.delta}
          </article>
        ))}
      </section>

      <section className="grid gap-3 lg:grid-cols-5">
        <article className="card lg:col-span-3">
          <h2 className="font-medium">Portfolio pace</h2>
          <p className="mt-1 text-sm text-muted">Average progress across the last eight weeks.</p>
          <LineChart values={series} labels={labels} label="Portfolio progress over eight weeks" />
        </article>
        <article className="card lg:col-span-2">
          <h2 className="font-medium">Task mix</h2>
          <p className="mt-1 mb-4 text-sm text-muted">Where the work sits today.</p>
          <Donut mix={mix} label="Task mix across the portfolio" />
        </article>
      </section>

      <section>
        <h2 className="font-medium">The path</h2>
        <p className="mt-1 mb-4 text-sm text-muted">Project data, then analysis, then a brief a person can still edit.</p>
        <Pipeline />
      </section>

      <section className="grid gap-3 lg:grid-cols-3">
        <article className="card">
          <h2 className="font-medium">Where the data sits</h2>
          <p className="mt-1 mb-4 text-sm text-muted">The sample set is ready. Sheets and CSV join it when you add them.</p>
          <SourceBars items={sources.map((item) => ({ label: item.label, count: item.count }))} />
        </article>
        <article className="card">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-medium">Needs a look</h2>
            <Link href="/reporting" className="text-sm text-teal-deep">
              Write reports
            </Link>
          </div>
          {attention.length === 0 ? (
            <p className="mt-4 text-sm text-muted">Every engagement is on track.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {attention.map(({ project, analysis }) => (
                <li key={project.id}>
                  <Link href={`/reporting?project=${project.id}`} className="flex items-center justify-between gap-3 py-3">
                    <span>
                      <span className="block font-medium">{project.name}</span>
                      <span className="text-sm text-muted">{project.client}</span>
                    </span>
                    <RagPill rag={analysis.rag} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </article>
        <article className="card">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-medium">Recent reports</h2>
            <Link href="/reports" className="text-sm text-teal-deep">
              History
            </Link>
          </div>
          <ul className="mt-3 divide-y divide-line">
            {data.reports.slice(0, 5).map((report) => (
              <li key={report.id}>
                <Link href={`/reports/${report.id}`} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <span>
                    <span className="block font-medium">
                      {report.projectName} · {audienceLabel(report.audience)}
                    </span>
                    <span className="text-muted">{formatStamp(report.createdAt)}</span>
                  </span>
                  <span className="text-muted">{report.status === "draft_created" ? "Draft created" : report.status === "reviewed" ? "Reviewed" : "Generated"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </article>
      </section>
    </div>
  );
}
