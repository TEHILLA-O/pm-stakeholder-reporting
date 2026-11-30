import { AudiencePill, RagPill } from "@/components/bits";
import { formatDate } from "@/lib/format";
import { todayISO } from "@/lib/dates";
import type { Project, ReportContent } from "@/lib/types";

export function ReportDocument({
  project,
  content,
  now,
}: {
  project: Project;
  content: ReportContent;
  now: Date;
}) {
  return (
    <article>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-teal-deep">Harbour and Pine</p>
        <AudiencePill audience={content.audience} />
      </div>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-serif text-4xl leading-none tracking-tight">{project.name}</h2>
          <p className="mt-2 text-sm text-muted">
            {project.client} · {formatDate(todayISO(now))}
          </p>
        </div>
        {content.audience === "executive" ? <RagPill rag={content.rag} /> : null}
      </div>

      {content.audience === "executive" ? (
        <div className="mt-8">
          <h3 className="font-serif text-2xl leading-snug">{content.headline}</h3>
          <p className="mt-4 text-[17px] leading-7">{content.paragraph}</p>
          <h3 className="mt-8 text-sm font-medium uppercase tracking-[0.12em] text-muted">Decisions needed</h3>
          {content.decisions.length === 0 ? (
            <p className="mt-3 text-sm">No decision is waiting on leadership.</p>
          ) : (
            <ol className="mt-3 grid gap-3">
              {content.decisions.map((decision) => (
                <li key={`${decision.title}-${decision.by}`} className="rounded-2xl bg-paper px-4 py-3">
                  <p className="font-medium">{decision.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{decision.why}</p>
                  <p className="mt-2 text-xs text-muted">
                    {decision.owner} · by {decision.by}
                  </p>
                </li>
              ))}
            </ol>
          )}
          <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {content.figures.map((figure) => (
              <div key={figure.label} className="rounded-2xl border border-line px-3 py-3">
                <dt className="text-xs text-muted">{figure.label}</dt>
                <dd className="mt-1 font-serif text-xl tabular-nums">{figure.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}

      {content.audience === "client" ? (
        <div className="mt-8">
          <p className="font-serif text-2xl">{content.greeting}</p>
          <p className="mt-4 text-[17px] leading-7">{content.progressSummary}</p>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-mist" aria-hidden>
            <div className="h-full origin-left bg-teal" style={{ width: "100%", transform: `scaleX(${Math.max(0, Math.min(100, content.progressPercent)) / 100})` }} />
          </div>
          <p className="mt-2 text-sm text-muted">{content.progressPercent}% complete</p>
          <h3 className="mt-8 text-sm font-medium uppercase tracking-[0.12em] text-muted">Next milestones</h3>
          <ul className="mt-3 grid gap-2">
            {content.milestones.map((milestone) => (
              <li key={`${milestone.name}-${milestone.when}`} className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line py-2 text-sm">
                <span className="font-medium">{milestone.name}</span>
                <span className="text-muted">
                  {milestone.state} · {milestone.when}
                </span>
              </li>
            ))}
          </ul>
          <h3 className="mt-8 text-sm font-medium uppercase tracking-[0.12em] text-muted">What we need from you</h3>
          {content.needs.length === 0 ? (
            <p className="mt-3 text-sm">Nothing is waiting on you this week.</p>
          ) : (
            <ul className="mt-3 grid gap-3">
              {content.needs.map((need) => (
                <li key={`${need.ask}-${need.by}`} className="rounded-2xl bg-paper px-4 py-3">
                  <p className="font-medium">{need.ask}</p>
                  <p className="mt-1 text-sm text-muted">{need.why}</p>
                  <p className="mt-2 text-xs text-muted">By {need.by}</p>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-6 text-sm leading-relaxed">{content.nextNote}</p>
        </div>
      ) : null}

      {content.audience === "team" ? (
        <div className="mt-8">
          <p className="text-[17px] leading-7">{content.focus}</p>
          <h3 className="mt-8 text-sm font-medium uppercase tracking-[0.12em] text-muted">Priorities</h3>
          <ol className="mt-3 grid gap-2">
            {content.priorities.map((priority, index) => (
              <li key={priority} className="flex gap-3 text-sm">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-mist text-xs font-medium text-teal-deep">{index + 1}</span>
                <span>{priority}</span>
              </li>
            ))}
          </ol>
          <h3 className="mt-8 text-sm font-medium uppercase tracking-[0.12em] text-muted">Tasks</h3>
          {content.tasks.length === 0 ? (
            <p className="mt-3 text-sm">No open task is on the list.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {content.tasks.map((task) => (
                <li key={`${task.title}-${task.owner}`} className="grid gap-1 py-3 text-sm sm:grid-cols-[1fr_auto] sm:items-baseline">
                  <span className="font-medium">{task.title}</span>
                  <span className="text-muted">
                    {task.owner} · {task.priority} · {task.state} · {task.due}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <h3 className="mt-8 text-sm font-medium uppercase tracking-[0.12em] text-muted">Blockers</h3>
          {content.blockers.length === 0 ? (
            <p className="mt-3 text-sm">No blockers are open.</p>
          ) : (
            <ul className="mt-3 grid gap-3">
              {content.blockers.map((blocker) => (
                <li key={blocker.title} className="rounded-2xl bg-bad-soft px-4 py-3 text-sm">
                  <p className="font-medium text-bad">{blocker.title}</p>
                  <p className="mt-1 text-ink">{blocker.impact}</p>
                  <p className="mt-2 text-xs text-muted">{blocker.owner}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </article>
  );
}
