import { todayISO } from "@/lib/dates";
import { audienceLabel, formatDate, formatMoney, ragLabel } from "@/lib/format";
import type { Audience, Project, ReportContent } from "@/lib/types";

export function draftSubject(project: Pick<Project, "name" | "client">, audience: Audience): string {
  if (audience === "executive") return `${project.name} executive brief`;
  if (audience === "client") return `${project.name} update for ${project.client}`;
  return `${project.name} team brief`;
}

export function defaultRecipients(project: Project, audience: Audience): string[] {
  if (audience === "executive") return [...project.executiveEmails];
  if (audience === "client") return [project.clientEmail];
  return [...project.teamEmails];
}

export class ApprovalError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ApprovalError";
  }
}

export function assertApproved(approved: boolean): void {
  if (approved !== true) {
    throw new ApprovalError("A person must approve this report before a draft is created.");
  }
}

function wrap(text: string, width = 72): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > width && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [""];
}

function block(lines: string[], text: string): void {
  lines.push(...wrap(text));
}

export function documentLines(project: Project, content: ReportContent, now = new Date()): string[] {
  const lines: string[] = [];
  lines.push("Harbour and Pine");
  lines.push(`${audienceLabel(content.audience)} brief, ${project.name}`);
  lines.push(formatDate(todayISO(now)));
  lines.push("");

  if (content.audience === "executive") {
    lines.push(`Status: ${ragLabel(content.rag)}`);
    lines.push("");
    block(lines, content.headline);
    lines.push("");
    block(lines, content.paragraph);
    lines.push("");
    lines.push("Decisions needed");
    if (content.decisions.length === 0) {
      lines.push("No decision is waiting on leadership.");
    } else {
      for (const decision of content.decisions) {
        block(lines, `· ${decision.title}. ${decision.why} ${decision.owner}, by ${decision.by}.`);
      }
    }
    lines.push("");
    lines.push("Figures");
    for (const figure of content.figures) lines.push(`${figure.label}: ${figure.value}`);
  }

  if (content.audience === "client") {
    block(lines, content.greeting);
    lines.push("");
    block(lines, content.progressSummary);
    lines.push("");
    lines.push("Next milestones");
    if (content.milestones.length === 0) lines.push("No milestone is on the plan.");
    for (const milestone of content.milestones) {
      lines.push(`· ${milestone.name}, ${milestone.state}, ${milestone.when}`);
    }
    lines.push("");
    lines.push("What we need from you");
    if (content.needs.length === 0) lines.push("Nothing is waiting on you this week.");
    for (const need of content.needs) {
      block(lines, `· ${need.ask}. ${need.why} By ${need.by}.`);
    }
    lines.push("");
    block(lines, content.nextNote);
  }

  if (content.audience === "team") {
    block(lines, content.focus);
    lines.push("");
    lines.push("Priorities");
    content.priorities.forEach((priority, index) => {
      block(lines, `${index + 1}. ${priority}`);
    });
    lines.push("");
    lines.push("Tasks");
    if (content.tasks.length === 0) lines.push("No open task is on the list.");
    for (const task of content.tasks) {
      lines.push(`· ${task.title}, ${task.owner}, ${task.priority}, ${task.state}, due ${task.due}`);
    }
    lines.push("");
    lines.push("Blockers");
    if (content.blockers.length === 0) lines.push("No blockers are open.");
    for (const blocker of content.blockers) {
      block(lines, `· ${blocker.title}. ${blocker.impact} Owner: ${blocker.owner}.`);
    }
  }

  lines.push("");
  lines.push(`Spend on the record: ${formatMoney(project.budgetSpent)} of ${formatMoney(project.budgetPlanned)}.`);
  lines.push("This draft was prepared for a person to review. It was not sent automatically.");
  return lines;
}

export function buildEmailBody(project: Project, content: ReportContent, now = new Date()): string {
  return documentLines(project, content, now).join("\n");
}
