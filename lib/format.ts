import type { Audience, Priority, Rag, TaskStatus } from "@/lib/types";
import { parseISODate } from "@/lib/dates";

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(parseISODate(iso));
}

export function formatDay(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(parseISODate(iso));
}

export function formatStamp(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/London",
  }).format(new Date(iso));
}

export function formatLong(now = new Date()): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/London",
  }).format(now);
}

export function formatMoney(value: number): string {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatPercent(value: number): string {
  return `${Math.round(value)}%`;
}

export function ragLabel(rag: Rag): string {
  if (rag === "green") return "On track";
  if (rag === "amber") return "At risk";
  return "Off track";
}

export function ragPhrase(rag: Rag): string {
  if (rag === "green") return "on track";
  if (rag === "amber") return "at risk";
  return "off track";
}

export function taskState(status: TaskStatus): string {
  if (status === "todo") return "To do";
  if (status === "in_progress") return "In progress";
  if (status === "blocked") return "Blocked";
  return "Done";
}

export function priorityLabel(priority: Priority): string {
  if (priority === "low") return "Low";
  if (priority === "medium") return "Medium";
  if (priority === "high") return "High";
  return "Critical";
}

export function audienceLabel(audience: Audience): string {
  if (audience === "executive") return "Executive";
  if (audience === "client") return "Client";
  return "Team";
}

export function statusLabel(status: string): string {
  if (status === "generated") return "Generated";
  if (status === "reviewed") return "Reviewed";
  if (status === "draft_created") return "Draft created";
  if (status === "upcoming") return "Upcoming";
  if (status === "at_risk") return "At risk";
  if (status === "missed") return "Missed";
  if (status === "done") return "Done";
  if (status === "open") return "Open";
  if (status === "decided") return "Decided";
  return status;
}

export function providerLabel(provider: string): string {
  if (provider === "gemini") return "Gemini";
  if (provider === "groq") return "Groq";
  if (provider === "openai") return "OpenAI";
  return "Rules engine";
}

export function greeting(now = new Date()): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      hour: "numeric",
      hourCycle: "h23",
      timeZone: "Europe/London",
    }).format(now),
  );
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}

export function plural(count: number, singular: string, pluralForm: string): string {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}
