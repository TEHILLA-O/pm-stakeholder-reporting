import { daysUntil } from "@/lib/dates";
import {
  firstName,
  formatDate,
  formatMoney,
  formatPercent,
  plural,
  priorityLabel,
  ragPhrase,
  statusLabel,
  taskState,
} from "@/lib/format";
import { expectedProgress, onTimePercent } from "@/lib/metrics";
import { sanitizeDeep } from "@/lib/sanitize";
import type {
  Analysis,
  ClientReport,
  Decision,
  ExecutiveReport,
  Milestone,
  Priority,
  Project,
  Rag,
  Risk,
  Task,
  TeamReport,
} from "@/lib/types";

export interface Pipeline {
  analysis: Analysis;
  executive: ExecutiveReport;
  client: ClientReport;
  team: TeamReport;
}

const priorityWeight: Record<Priority, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

function sentence(text: string): string {
  const clean = text.trim();
  if (!clean) return "";
  return /[.!?]$/.test(clean) ? clean : `${clean}.`;
}

function paragraph(parts: Array<string | false | null | undefined>): string {
  return parts.filter((part): part is string => Boolean(part)).map(sentence).join(" ");
}

function budgetRatio(project: Project): number {
  if (project.budgetPlanned <= 0) return 0;
  return project.budgetSpent / project.budgetPlanned;
}

function openDecisions(project: Project): Decision[] {
  return project.decisions
    .filter((decision) => decision.status === "open")
    .slice()
    .sort((a, b) => a.due.localeCompare(b.due));
}

function missedMilestones(project: Project, now: Date): Milestone[] {
  return project.milestones.filter((milestone) => milestone.status !== "done" && daysUntil(milestone.due, now) < 0);
}

function upcomingMilestones(project: Project, now: Date): Milestone[] {
  return project.milestones
    .filter((milestone) => milestone.status !== "done" && daysUntil(milestone.due, now) >= 0)
    .slice()
    .sort((a, b) => a.due.localeCompare(b.due));
}

function blockers(project: Project): Task[] {
  return project.tasks.filter((task) => task.status === "blocked").slice().sort(compareTasks);
}

function compareTasks(a: Task, b: Task): number {
  const score = (task: Task) => priorityWeight[task.priority] + (task.status === "blocked" ? -0.4 : 0);
  const diff = score(a) - score(b);
  if (diff !== 0) return diff;
  return a.due.localeCompare(b.due);
}

export function judgeProject(project: Project, now: Date): { rag: Rag; reasons: string[] } {
  const expected = expectedProgress(project, now);
  const gap = expected - project.progress;
  const ratio = budgetRatio(project);
  const missed = missedMilestones(project, now);
  const atRisk = project.milestones.filter(
    (milestone) => milestone.status === "at_risk" && daysUntil(milestone.due, now) >= 0,
  );
  const blocked = blockers(project);
  const critical = blocked.filter((task) => task.priority === "critical");
  const soonDecisions = openDecisions(project).filter((decision) => daysUntil(decision.due, now) <= 14);
  const overdueAsks = project.clientAsks.filter((ask) => daysUntil(ask.due, now) < 0);

  const red: string[] = [];
  if (missed.length > 0) red.push("A milestone has been missed.");
  if (ratio > 1) red.push("Spend has passed the plan.");
  if (gap > 25) red.push("Progress is far behind the calendar.");
  if (critical.length > 0) red.push("A critical task is blocked.");
  if (red.length > 0) return { rag: "red", reasons: red };

  const amber: string[] = [];
  if (blocked.length > 0) amber.push("A task is blocked.");
  if (atRisk.length > 0) amber.push("A milestone is at risk.");
  if (soonDecisions.length > 0) amber.push("A decision is due soon.");
  if (overdueAsks.length > 0) amber.push("A client reply is overdue.");
  if (gap > 10) amber.push("Progress is behind the calendar.");
  if (ratio > 0.95 && project.progress < 80) amber.push("Spend is high for the amount of progress.");
  if (amber.length > 0) return { rag: "amber", reasons: amber };

  return { rag: "green", reasons: ["Progress, spend, and the calendar agree."] };
}

function signalsFor(project: Project, now: Date, rag: Rag, gap: number): string[] {
  const signals: string[] = [];
  if (rag === "green") signals.push("On track");
  if (missedMilestones(project, now).length > 0) signals.push("Missed milestone");
  if (blockers(project).length > 0) signals.push("Blocked work");
  if (openDecisions(project).some((decision) => daysUntil(decision.due, now) <= 14)) signals.push("Decision due");
  if (project.clientAsks.some((ask) => daysUntil(ask.due, now) < 0)) signals.push("Client waiting");
  if (gap > 10) signals.push("Behind the calendar");
  const ratio = budgetRatio(project);
  if (ratio > 1 || (ratio > 0.95 && project.progress < 80)) signals.push("Spend");
  return signals.length > 0 ? signals : ["On track"];
}

function risksFor(project: Project, now: Date, gap: number): Risk[] {
  const risks: Risk[] = [];
  for (const milestone of missedMilestones(project, now)) {
    risks.push({
      title: milestone.name,
      severity: "High",
      detail: `This milestone was due ${formatDate(milestone.due)}.`,
    });
  }
  for (const task of blockers(project)) {
    risks.push({
      title: task.title,
      severity: task.priority === "critical" ? "High" : "Medium",
      detail: task.blocker || "This task is blocked.",
    });
  }
  for (const ask of project.clientAsks.filter((item) => daysUntil(item.due, now) < 0)) {
    risks.push({
      title: ask.ask,
      severity: "Medium",
      detail: `${ask.owner} was due to reply by ${formatDate(ask.due)}.`,
    });
  }
  if (gap > 10) {
    risks.push({
      title: "Calendar",
      severity: gap > 25 ? "High" : "Medium",
      detail: `Progress is ${gap} points behind the share of time already used.`,
    });
  }
  if (budgetRatio(project) > 1) {
    risks.push({
      title: "Spend",
      severity: "High",
      detail: "Spend has passed the planned amount.",
    });
  }
  return risks;
}

function priorityLines(project: Project, now: Date): string[] {
  const lines: string[] = [];
  for (const task of blockers(project)) {
    lines.push(task.blocker ? `Clear ${task.title}. ${sentence(task.blocker)}` : `Clear ${task.title}.`);
  }
  for (const decision of openDecisions(project)) {
    lines.push(`Decide: ${decision.title}.`);
  }
  const next = upcomingMilestones(project, now)[0];
  if (next) lines.push(`Protect ${next.name}, due ${formatDate(next.due)}.`);
  const unique = [...new Set(lines.map((line) => line.replace(/\.\./g, ".")))];
  if (unique.length === 0) unique.push("Keep the open tasks moving in due date order.");
  return unique.slice(0, 3);
}

export function analyzeProject(project: Project, now: Date): Analysis {
  const { rag, reasons } = judgeProject(project, now);
  const expected = expectedProgress(project, now);
  const gap = expected - project.progress;
  const done = project.tasks.filter((task) => task.status === "done").length;
  const total = project.tasks.length;
  const blocked = blockers(project);
  const next = upcomingMilestones(project, now)[0];
  const missed = missedMilestones(project, now)[0];
  const ratio = budgetRatio(project);
  const taskLine =
    total === 0
      ? "No tasks are on the record"
      : done === 1
        ? `1 of ${total} tasks is done`
        : `${done} of ${total} tasks are done`;

  const summary = paragraph([
    `${project.name} is ${ragPhrase(rag)} for ${project.client}`,
    taskLine,
    `The calendar expects about ${expected} percent by today`,
    missed ? `${missed.name} was missed` : false,
    blocked[0] ? `Blocked work: ${blocked[0].title}` : "Nothing is blocked",
    next ? `Next milestone is ${next.name}` : false,
  ]);

  return {
    projectId: project.id,
    rag,
    ragReason: reasons.join(" "),
    summary,
    progress: project.progress,
    expectedProgress: expected,
    scheduleGap: gap,
    onTime: onTimePercent(project, now),
    budgetRatio: Math.round(ratio * 1000) / 1000,
    tasksDone: done,
    tasksTotal: total,
    signals: signalsFor(project, now, rag, gap),
    risks: risksFor(project, now, gap),
    decisions: openDecisions(project).map((decision) => ({
      title: decision.title,
      context: decision.context,
      owner: decision.owner,
      due: decision.due,
    })),
    asks: project.clientAsks
      .slice()
      .sort((a, b) => a.due.localeCompare(b.due))
      .map((ask) => ({ ask: ask.ask, why: ask.why, owner: ask.owner, due: ask.due })),
    blockers: blocked.map((task) => ({
      title: task.title,
      impact: task.blocker || "This task is blocked.",
      owner: task.assignee,
    })),
    priorities: priorityLines(project, now),
  };
}

function budgetSentence(project: Project): string {
  const ratio = budgetRatio(project);
  if (project.budgetPlanned <= 0) return "No budget figure is on the record";
  if (ratio > 1) return "Spend has passed the plan";
  return `Spend is at ${Math.round(ratio * 100)} percent of the plan`;
}

export function buildPipeline(project: Project, now: Date): Pipeline {
  const analysis = analyzeProject(project, now);
  const done = analysis.tasksDone;
  const total = analysis.tasksTotal;
  const taskLine =
    total === 0
      ? "No tasks are on the record"
      : done === 1
        ? `1 of ${total} tasks is done`
        : `${done} of ${total} tasks are done`;
  const missed = missedMilestones(project, now)[0];
  const next = upcomingMilestones(project, now)[0];
  const decision = analysis.decisions[0];
  const doneMilestone = project.milestones
    .filter((milestone) => milestone.status === "done")
    .slice()
    .sort((a, b) => b.due.localeCompare(a.due))[0];

  const executive: ExecutiveReport = {
    audience: "executive",
    headline: `${project.name} is ${ragPhrase(analysis.rag)}`,
    paragraph: paragraph([
      `${project.name} for ${project.client} is ${ragPhrase(analysis.rag)}`,
      `Progress is ${project.progress} percent, and ${taskLine}`,
      budgetSentence(project),
      missed ? `The ${missed.name} milestone was missed` : false,
      next ? `Next is ${next.name} on ${formatDate(next.due)}` : false,
      decision ? `A decision is needed: ${decision.title}` : "No decision is waiting on leadership",
    ]),
    rag: analysis.rag,
    ragReason: analysis.ragReason,
    decisions: analysis.decisions.map((item) => ({
      title: item.title,
      why: item.context,
      owner: item.owner,
      by: formatDate(item.due),
    })),
    figures: [
      { label: "Progress", value: formatPercent(project.progress) },
      { label: "Tasks", value: total === 0 ? "None" : `${done} of ${total}` },
      { label: "On time", value: formatPercent(analysis.onTime) },
      { label: "Spend", value: formatMoney(project.budgetSpent) },
    ],
  };

  const client: ClientReport = {
    audience: "client",
    greeting: `Hello ${firstName(project.clientContact)}.`,
    progressSummary: paragraph([
      `${project.name} is ${project.progress} percent complete`,
      doneMilestone ? `${doneMilestone.name} is done` : false,
      missed ? `${missed.name} was missed` : false,
      next ? `Next is ${next.name} on ${formatDate(next.due)}` : "The plan has no open milestone",
    ]),
    progressPercent: project.progress,
    milestones: project.milestones
      .slice()
      .sort((a, b) => a.due.localeCompare(b.due))
      .map((milestone) => ({
        name: milestone.name,
        when: formatDate(milestone.due),
        state: statusLabel(milestone.status === "done" ? "done" : milestoneIsMissed(milestone, now) ? "missed" : milestone.status),
      })),
    needs: analysis.asks.map((ask) => ({
      ask: ask.ask,
      why: ask.why,
      by: formatDate(ask.due),
    })),
    nextNote:
      analysis.asks.length === 0
        ? "Nothing is waiting on you this week. We will write again at the next milestone."
        : analysis.asks.some((ask) => daysUntil(ask.due, now) < 0)
          ? "The first item is already late, so it is the one that unlocks the rest."
          : "The list above is everything we need from you before the next milestone.",
  };

  const openTasks = project.tasks.filter((task) => task.status !== "done").slice().sort(compareTasks).slice(0, 6);
  const blocked = blockers(project);
  const team: TeamReport = {
    audience: "team",
    focus: paragraph([
      blocked.length > 0
        ? `${plural(blocked.length, "blocker is", "blockers are")} open`
        : "No blockers are open",
      blocked[0]?.blocker || false,
      next ? `The next milestone is ${next.name} on ${formatDate(next.due)}` : false,
      `${taskLine}`,
    ]),
    tasks: openTasks.map((task) => ({
      title: task.title,
      owner: task.assignee,
      priority: priorityLabel(task.priority),
      due: formatDate(task.due),
      state: taskState(task.status),
    })),
    blockers: analysis.blockers,
    priorities: analysis.priorities,
  };

  return sanitizeDeep({ analysis, executive, client, team });
}

function milestoneIsMissed(milestone: Milestone, now: Date): boolean {
  return milestone.status !== "done" && daysUntil(milestone.due, now) < 0;
}
