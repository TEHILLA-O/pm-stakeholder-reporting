import { addDays } from "@/lib/dates";
import type { MilestoneStatus, Priority, Project, Source, TaskStatus } from "@/lib/types";

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  const input = text.replace(/^\uFEFF/, "");
  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];
    if (inQuotes) {
      if (char === '"') {
        if (input[index + 1] === '"') {
          cell += '"';
          index += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += char;
      }
      continue;
    }
    if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (char !== "\r") {
      cell += char;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((entry) => entry.some((value) => value.trim() !== ""));
}

function slug(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

function taskStatus(value: string): TaskStatus {
  const text = value.trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (["done", "complete", "completed"].includes(text)) return "done";
  if (["blocked", "stuck"].includes(text)) return "blocked";
  if (["in_progress", "doing", "started", "progress"].includes(text)) return "in_progress";
  return "todo";
}

function priority(value: string): Priority {
  const text = value.trim().toLowerCase();
  if (text === "critical") return "critical";
  if (text === "high") return "high";
  if (text === "low") return "low";
  return "medium";
}

function milestoneStatus(value: string): MilestoneStatus {
  const text = value.trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (text === "done" || text === "complete") return "done";
  if (text === "missed") return "missed";
  if (text === "at_risk" || text === "risk") return "at_risk";
  return "upcoming";
}

function isDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value.trim());
}

function number(value: string | undefined): number | null {
  if (!value || value.trim() === "") return null;
  const parsed = Number(value.replace(/[£,]/g, ""));
  return Number.isFinite(parsed) ? parsed : null;
}

export function projectsFromTable(
  rows: string[][],
  source: Source,
  now = new Date(),
): { projects: Project[]; warnings: string[] } {
  if (rows.length < 2) {
    throw new Error("The file needs a header row and at least one project row.");
  }
  const headers = rows[0].map((header) => header.trim().toLowerCase());
  const required = ["project", "client", "task", "assignee", "status", "due"];
  const missing = required.filter((header) => !headers.includes(header));
  if (missing.length > 0) {
    throw new Error(`The file is missing columns: ${missing.join(", ")}.`);
  }
  const index = new Map(headers.map((header, position) => [header, position]));
  const cell = (row: string[], header: string) => (row[index.get(header) ?? -1] ?? "").trim();
  const warnings: string[] = [];
  const grouped = new Map<string, string[][]>();
  for (const row of rows.slice(1)) {
    const name = cell(row, "project");
    if (!name) {
      warnings.push("A row with no project name was skipped.");
      continue;
    }
    const bucket = grouped.get(name) ?? [];
    bucket.push(row);
    grouped.set(name, bucket);
  }

  const projects: Project[] = [];
  for (const [name, group] of grouped) {
    const first = group[0];
    const id = `${source}${slug(name)}`;
    if (!slug(name)) {
      warnings.push(`Could not use the project name ${name}.`);
      continue;
    }
    const client = cell(first, "client") || "Unnamed client";
    const clientEmail = cell(first, "client_email");
    if (!clientEmail) warnings.push(`${name} has no client email, so drafts use hello@example.com.`);
    const progressCell = group.map((row) => number(cell(row, "progress"))).find((value) => value !== null);
    const tasks = group
      .map((row, taskIndex) => {
        const title = cell(row, "task");
        if (!title) return null;
        const dueCell = cell(row, "due");
        const due = isDate(dueCell) ? dueCell : addDays(now, 14);
        if (!isDate(dueCell)) warnings.push(`${name} has a task with no due date. It was set 14 days out.`);
        const status = taskStatus(cell(row, "status"));
        return {
          id: `${id}t${taskIndex + 1}`,
          title,
          assignee: cell(row, "assignee") || "Unassigned",
          status,
          priority: priority(cell(row, "priority")),
          due,
          blocker: cell(row, "blocker") || undefined,
          completedDaysAgo: status === "done" ? 10 : undefined,
        };
      })
      .filter((task): task is NonNullable<typeof task> => task !== null);

    const done = tasks.filter((task) => task.status === "done").length;
    const progress = progressCell ?? (tasks.length === 0 ? 0 : Math.round((done / tasks.length) * 100));
    const planned = number(cell(first, "budget_planned")) ?? 0;
    const spent = number(cell(first, "budget_spent")) ?? 0;
    const team = (cell(first, "team") || tasks.map((task) => task.assignee).join(";"))
      .split(/[;]/)
      .map((name) => name.trim())
      .filter(Boolean);
    const uniqueTeam = [...new Set(team)];
    const lead = cell(first, "lead") || uniqueTeam[0] || "Unassigned";
    const start = isDate(cell(first, "start")) ? cell(first, "start") : addDays(now, -60);
    const end = isDate(cell(first, "end")) ? cell(first, "end") : addDays(now, 60);

    const milestones = group
      .map((row, milestoneIndex) => {
        const milestoneName = cell(row, "milestone");
        if (!milestoneName) return null;
        const dueCell = cell(row, "milestone_due");
        return {
          id: `${id}m${milestoneIndex + 1}`,
          name: milestoneName,
          due: isDate(dueCell) ? dueCell : addDays(now, 21),
          status: milestoneStatus(cell(row, "milestone_status")),
          completedDaysAgo: milestoneStatus(cell(row, "milestone_status")) === "done" ? 10 : undefined,
        };
      })
      .filter((milestone): milestone is NonNullable<typeof milestone> => milestone !== null);

    const seenMilestones = new Map(milestones.map((milestone) => [milestone.name, milestone]));
    const decisions = group
      .map((row, decisionIndex) => {
        const title = cell(row, "decision");
        if (!title) return null;
        const dueCell = cell(row, "decision_due");
        const statusCell = cell(row, "decision_status").toLowerCase();
        return {
          id: `${id}d${decisionIndex + 1}`,
          title,
          context: cell(row, "decision_context") || "Imported from the sheet.",
          owner: cell(row, "decision_owner") || lead,
          due: isDate(dueCell) ? dueCell : addDays(now, 14),
          status: statusCell === "decided" ? ("decided" as const) : ("open" as const),
        };
      })
      .filter((decision): decision is NonNullable<typeof decision> => decision !== null);

    const asks = group
      .map((row, askIndex) => {
        const ask = cell(row, "ask");
        if (!ask) return null;
        const dueCell = cell(row, "ask_due");
        return {
          id: `${id}a${askIndex + 1}`,
          ask,
          why: cell(row, "ask_why") || "Imported from the sheet.",
          owner: cell(row, "ask_owner") || cell(first, "client_contact") || client,
          due: isDate(dueCell) ? dueCell : addDays(now, 14),
        };
      })
      .filter((ask): ask is NonNullable<typeof ask> => ask !== null);

    const executiveEmails = (cell(first, "executive_email") || "imani.cole@harbourpine.example")
      .split(";")
      .map((email) => email.trim())
      .filter(Boolean);

    projects.push({
      id,
      name,
      client,
      clientContact: cell(first, "client_contact") || client,
      clientEmail: clientEmail || "hello@example.com",
      summary: cell(first, "summary") || `${name} for ${client}.`,
      phase: cell(first, "phase") || "Build",
      lead,
      team: uniqueTeam.length > 0 ? uniqueTeam : [lead],
      executiveEmails,
      teamEmails: (cell(first, "team_email") || "")
        .split(";")
        .map((email) => email.trim())
        .filter(Boolean),
      start,
      end,
      progress: Math.max(0, Math.min(100, Math.round(progress))),
      budgetPlanned: planned,
      budgetSpent: spent,
      budgetSpentPrior: number(cell(first, "budget_spent_prior")) ?? Math.round(spent * 0.94),
      currency: "GBP",
      tasks,
      milestones: [...seenMilestones.values()],
      decisions,
      clientAsks: asks,
      weeklyProgress: Array.from({ length: 8 }, (_, step) => Math.round((progress * (step + 1)) / 8)),
      source,
    });
  }

  return { projects, warnings };
}

export function projectsFromCsv(text: string, source: Source, now = new Date()) {
  return projectsFromTable(parseCsv(text), source, now);
}
