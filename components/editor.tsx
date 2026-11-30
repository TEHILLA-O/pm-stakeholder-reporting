"use client";

import { useId } from "react";

import { Button } from "@/components/ui";
import { ragLabel } from "@/lib/format";
import type { ExecutiveReport, Rag, ReportContent } from "@/lib/types";

function Field({
  label,
  value,
  onChange,
  multiline = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
}) {
  const id = useId();
  return (
    <label className="grid gap-1.5 text-sm" htmlFor={id}>
      <span className="text-muted">{label}</span>
      {multiline ? (
        <textarea id={id} className="field min-h-28 resize-y" value={value} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <input id={id} className="field" value={value} onChange={(event) => onChange(event.target.value)} />
      )}
    </label>
  );
}

export function ReportEditor({ content, onChange }: { content: ReportContent; onChange: (content: ReportContent) => void }) {
  if (content.audience === "executive") {
    return (
      <div className="grid gap-4">
        <fieldset className="grid gap-2">
          <legend className="text-sm text-muted">Status</legend>
          <div className="flex flex-wrap gap-2">
            {(["green", "amber", "red"] as Rag[]).map((rag) => (
              <label key={rag} className="press inline-flex h-10 items-center gap-2 rounded-full border border-line bg-white px-3 text-sm">
                <input
                  type="radio"
                  name="rag"
                  checked={content.rag === rag}
                  onChange={() => onChange({ ...content, rag })}
                />
                {ragLabel(rag)}
              </label>
            ))}
          </div>
        </fieldset>
        <Field label="Headline" value={content.headline} onChange={(headline) => onChange({ ...content, headline })} />
        <Field label="Paragraph" value={content.paragraph} multiline onChange={(paragraph) => onChange({ ...content, paragraph })} />
        <Field label="Why this status" value={content.ragReason} multiline onChange={(ragReason) => onChange({ ...content, ragReason })} />
        <ListHeading title="Decisions needed" onAdd={() => onChange({ ...content, decisions: [...content.decisions, { title: "", why: "", owner: "", by: "" }] })} addLabel="Add a decision" />
        {content.decisions.map((decision, index) => (
          <div key={`decision-${index}`} className="grid gap-3 rounded-2xl bg-paper p-3">
            <Field label="Decision" value={decision.title} onChange={(title) => onChange(updateDecision(content, index, { title }))} />
            <Field label="Why it matters" value={decision.why} multiline onChange={(why) => onChange(updateDecision(content, index, { why }))} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Owner" value={decision.owner} onChange={(owner) => onChange(updateDecision(content, index, { owner }))} />
              <Field label="By" value={decision.by} onChange={(by) => onChange(updateDecision(content, index, { by }))} />
            </div>
            <Button variant="ghost" size="sm" className="justify-self-start" onClick={() => onChange({ ...content, decisions: content.decisions.filter((_, item) => item !== index) })}>
              Remove
            </Button>
          </div>
        ))}
      </div>
    );
  }

  if (content.audience === "client") {
    return (
      <div className="grid gap-4">
        <Field label="Greeting" value={content.greeting} onChange={(greeting) => onChange({ ...content, greeting })} />
        <Field label="Progress" value={content.progressSummary} multiline onChange={(progressSummary) => onChange({ ...content, progressSummary })} />
        <label className="grid gap-1.5 text-sm">
          <span className="text-muted">Percent complete</span>
          <input
            className="field"
            type="number"
            min={0}
            max={100}
            value={content.progressPercent}
            onChange={(event) => onChange({ ...content, progressPercent: Number(event.target.value) })}
          />
        </label>
        <ListHeading title="Milestones" onAdd={() => onChange({ ...content, milestones: [...content.milestones, { name: "", when: "", state: "Upcoming" }] })} addLabel="Add a milestone" />
        {content.milestones.map((milestone, index) => (
          <div key={`milestone-${index}`} className="grid gap-3 rounded-2xl bg-paper p-3">
            <Field label="Milestone" value={milestone.name} onChange={(name) => onChange(updateAt(content, "milestones", index, { name }))} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="When" value={milestone.when} onChange={(when) => onChange(updateAt(content, "milestones", index, { when }))} />
              <Field label="State" value={milestone.state} onChange={(state) => onChange(updateAt(content, "milestones", index, { state }))} />
            </div>
            <Button variant="ghost" size="sm" className="justify-self-start" onClick={() => onChange({ ...content, milestones: content.milestones.filter((_, item) => item !== index) })}>
              Remove
            </Button>
          </div>
        ))}
        <ListHeading title="What we need from you" onAdd={() => onChange({ ...content, needs: [...content.needs, { ask: "", why: "", by: "" }] })} addLabel="Add an ask" />
        {content.needs.map((need, index) => (
          <div key={`need-${index}`} className="grid gap-3 rounded-2xl bg-paper p-3">
            <Field label="Ask" value={need.ask} onChange={(ask) => onChange(updateAt(content, "needs", index, { ask }))} />
            <Field label="Why" value={need.why} multiline onChange={(why) => onChange(updateAt(content, "needs", index, { why }))} />
            <Field label="By" value={need.by} onChange={(by) => onChange(updateAt(content, "needs", index, { by }))} />
            <Button variant="ghost" size="sm" className="justify-self-start" onClick={() => onChange({ ...content, needs: content.needs.filter((_, item) => item !== index) })}>
              Remove
            </Button>
          </div>
        ))}
        <Field label="Closing note" value={content.nextNote} multiline onChange={(nextNote) => onChange({ ...content, nextNote })} />
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      <Field label="Focus" value={content.focus} multiline onChange={(focus) => onChange({ ...content, focus })} />
      <ListHeading
        title="Priorities"
        onAdd={() => onChange({ ...content, priorities: [...content.priorities, ""] })}
        addLabel="Add a priority"
      />
      {content.priorities.map((priority, index) => (
        <div key={`priority-${index}`} className="grid gap-2">
          <Field
            label={`Priority ${index + 1}`}
            value={priority}
            onChange={(value) =>
              onChange({
                ...content,
                priorities: content.priorities.map((item, itemIndex) => (itemIndex === index ? value : item)),
              })
            }
          />
          <Button variant="ghost" size="sm" className="justify-self-start" onClick={() => onChange({ ...content, priorities: content.priorities.filter((_, item) => item !== index) })}>
            Remove
          </Button>
        </div>
      ))}
      <ListHeading title="Tasks" onAdd={() => onChange({ ...content, tasks: [...content.tasks, { title: "", owner: "", priority: "Medium", due: "", state: "To do" }] })} addLabel="Add a task" />
      {content.tasks.map((task, index) => (
        <div key={`task-${index}`} className="grid gap-3 rounded-2xl bg-paper p-3">
          <Field label="Task" value={task.title} onChange={(title) => onChange(updateAt(content, "tasks", index, { title }))} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Owner" value={task.owner} onChange={(owner) => onChange(updateAt(content, "tasks", index, { owner }))} />
            <Field label="Priority" value={task.priority} onChange={(priority) => onChange(updateAt(content, "tasks", index, { priority }))} />
            <Field label="State" value={task.state} onChange={(state) => onChange(updateAt(content, "tasks", index, { state }))} />
            <Field label="Due" value={task.due} onChange={(due) => onChange(updateAt(content, "tasks", index, { due }))} />
          </div>
          <Button variant="ghost" size="sm" className="justify-self-start" onClick={() => onChange({ ...content, tasks: content.tasks.filter((_, item) => item !== index) })}>
            Remove
          </Button>
        </div>
      ))}
      <ListHeading title="Blockers" onAdd={() => onChange({ ...content, blockers: [...content.blockers, { title: "", impact: "", owner: "" }] })} addLabel="Add a blocker" />
      {content.blockers.map((blocker, index) => (
        <div key={`blocker-${index}`} className="grid gap-3 rounded-2xl bg-paper p-3">
          <Field label="Blocker" value={blocker.title} onChange={(title) => onChange(updateAt(content, "blockers", index, { title }))} />
          <Field label="Impact" value={blocker.impact} multiline onChange={(impact) => onChange(updateAt(content, "blockers", index, { impact }))} />
          <Field label="Owner" value={blocker.owner} onChange={(owner) => onChange(updateAt(content, "blockers", index, { owner }))} />
          <Button variant="ghost" size="sm" className="justify-self-start" onClick={() => onChange({ ...content, blockers: content.blockers.filter((_, item) => item !== index) })}>
            Remove
          </Button>
        </div>
      ))}
    </div>
  );
}

function ListHeading({ title, onAdd, addLabel }: { title: string; onAdd: () => void; addLabel: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h3 className="text-sm font-medium">{title}</h3>
      <Button variant="quiet" size="sm" onClick={onAdd}>
        {addLabel}
      </Button>
    </div>
  );
}

function updateDecision(content: ExecutiveReport, index: number, patch: Partial<ExecutiveReport["decisions"][number]>): ExecutiveReport {
  return {
    ...content,
    decisions: content.decisions.map((decision, item) => (item === index ? { ...decision, ...patch } : decision)),
  };
}

function updateAt<T extends { audience: "client" | "team" }, K extends keyof T>(content: T, key: K, index: number, patch: Partial<T[K] extends Array<infer Item> ? Item : never>): T {
  const list = content[key];
  if (!Array.isArray(list)) return content;
  return {
    ...content,
    [key]: list.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)),
  };
}
