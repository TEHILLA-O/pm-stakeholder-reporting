import { addDays, daysUntil, shiftDate } from "@/lib/dates";
import { formatDay } from "@/lib/format";
import type { Milestone, Project, Task } from "@/lib/types";

export function expectedProgress(project: Project, now: Date): number {
  const start = Date.parse(`${project.start}T00:00:00Z`);
  const end = Date.parse(`${project.end}T00:00:00Z`);
  const today = Date.parse(`${addDays(now, 0)}T00:00:00Z`);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return project.progress;
  if (today <= start) return 0;
  if (today >= end) return 100;
  return Math.round(((today - start) / (end - start)) * 100);
}

export function taskIsLate(task: Task, now: Date): boolean {
  if (task.status === "done") return false;
  return daysUntil(task.due, now) < 0;
}

export function milestoneIsLate(milestone: Milestone, now: Date): boolean {
  if (milestone.status === "done") return false;
  return daysUntil(milestone.due, now) < 0;
}

export function onTimePercent(project: Project, now: Date): number {
  const total = project.tasks.length + project.milestones.length;
  if (total === 0) return 100;
  const lateTasks = project.tasks.filter((task) => taskIsLate(task, now)).length;
  const lateMilestones = project.milestones.filter((milestone) => milestoneIsLate(milestone, now)).length;
  return Math.round(((total - lateTasks - lateMilestones) / total) * 100);
}

export function viewProject(project: Project, daysAgo: number): Project {
  if (daysAgo <= 0) return project;
  const tasks = project.tasks.map((task) => {
    if (task.status === "done" && (task.completedDaysAgo ?? 999) <= daysAgo) {
      return { ...task, status: "in_progress" as const, completedDaysAgo: undefined };
    }
    return task;
  });
  const milestones = project.milestones.map((milestone) => {
    if (milestone.status === "done" && (milestone.completedDaysAgo ?? 999) <= daysAgo) {
      return { ...milestone, status: "upcoming" as const, completedDaysAgo: undefined };
    }
    return milestone;
  });
  const stepsBack = Math.min(
    project.weeklyProgress.length - 1,
    Math.max(1, Math.round(daysAgo / 7)),
  );
  const progress =
    project.weeklyProgress[project.weeklyProgress.length - 1 - stepsBack] ?? project.progress;
  return {
    ...project,
    tasks,
    milestones,
    progress,
    budgetSpent: project.budgetSpentPrior,
  };
}

export interface CountSnapshot {
  progress: number;
  tasksDone: number;
  tasksTotal: number;
  onTime: number;
  budget: number;
  budgetSpent: number;
  budgetPlanned: number;
}

export function snapshot(projects: Project[], now: Date): CountSnapshot {
  const tasks = projects.flatMap((project) => project.tasks);
  const done = tasks.filter((task) => task.status === "done").length;
  const planned = projects.reduce((sum, project) => sum + project.budgetPlanned, 0);
  const spent = projects.reduce((sum, project) => sum + project.budgetSpent, 0);
  const progress = projects.length
    ? Math.round(projects.reduce((sum, project) => sum + project.progress, 0) / projects.length)
    : 0;
  const onTime = projects.length
    ? Math.round(projects.reduce((sum, project) => sum + onTimePercent(project, now), 0) / projects.length)
    : 100;
  return {
    progress,
    tasksDone: done,
    tasksTotal: tasks.length,
    onTime,
    budget: planned === 0 ? 0 : Math.round((spent / planned) * 100),
    budgetSpent: spent,
    budgetPlanned: planned,
  };
}

export function portfolio(projects: Project[], now: Date) {
  const current = snapshot(projects, now);
  const priorProjects = projects.map((project) => viewProject(project, 7));
  const prior = snapshot(priorProjects, shiftDate(now, -7));
  return { current, prior };
}

export function weekLabels(now: Date): string[] {
  return Array.from({ length: 8 }, (_, index) => formatDay(addDays(now, -7 * (7 - index))));
}

export function portfolioSeries(projects: Project[]): number[] {
  const length = 8;
  return Array.from({ length }, (_, index) => {
    if (projects.length === 0) return 0;
    const total = projects.reduce((sum, project) => sum + (project.weeklyProgress[index] ?? project.progress), 0);
    return Math.round(total / projects.length);
  });
}

export interface TaskMix {
  done: number;
  inProgress: number;
  blocked: number;
  todo: number;
}

export function taskMix(projects: Project[]): TaskMix {
  const tasks = projects.flatMap((project) => project.tasks);
  return {
    done: tasks.filter((task) => task.status === "done").length,
    inProgress: tasks.filter((task) => task.status === "in_progress").length,
    blocked: tasks.filter((task) => task.status === "blocked").length,
    todo: tasks.filter((task) => task.status === "todo").length,
  };
}

export function sourceMix(projects: Project[]) {
  const count = (source: Project["source"]) => projects.filter((project) => project.source === source).length;
  return [
    { label: "Demo set", source: "mock" as const, count: count("mock") },
    { label: "CSV upload", source: "csv" as const, count: count("csv") },
    { label: "Google Sheets", source: "sheets" as const, count: count("sheets") },
  ];
}
