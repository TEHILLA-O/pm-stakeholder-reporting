export type Rag = "green" | "amber" | "red";

export type TaskStatus = "todo" | "in_progress" | "blocked" | "done";

export type Priority = "low" | "medium" | "high" | "critical";

export type MilestoneStatus = "done" | "upcoming" | "at_risk" | "missed";

export type Source = "mock" | "csv" | "sheets";

export type Audience = "executive" | "client" | "team";

export type ProviderId = "rules" | "gemini" | "groq" | "openai";

export type ReportStatus = "generated" | "reviewed" | "draft_created";

export interface Task {
  id: string;
  title: string;
  assignee: string;
  status: TaskStatus;
  priority: Priority;
  due: string;
  blocker?: string;
  completedDaysAgo?: number;
}

export interface Milestone {
  id: string;
  name: string;
  due: string;
  status: MilestoneStatus;
  completedDaysAgo?: number;
}

export interface Decision {
  id: string;
  title: string;
  context: string;
  owner: string;
  due: string;
  status: "open" | "decided";
}

export interface ClientAsk {
  id: string;
  ask: string;
  why: string;
  owner: string;
  due: string;
}

export interface Project {
  id: string;
  name: string;
  client: string;
  clientContact: string;
  clientEmail: string;
  summary: string;
  phase: string;
  lead: string;
  team: string[];
  executiveEmails: string[];
  teamEmails: string[];
  start: string;
  end: string;
  progress: number;
  budgetPlanned: number;
  budgetSpent: number;
  budgetSpentPrior: number;
  currency: "GBP";
  tasks: Task[];
  milestones: Milestone[];
  decisions: Decision[];
  clientAsks: ClientAsk[];
  weeklyProgress: number[];
  source: Source;
}

export interface Risk {
  title: string;
  severity: "High" | "Medium" | "Low";
  detail: string;
}

export interface Analysis {
  projectId: string;
  rag: Rag;
  ragReason: string;
  summary: string;
  progress: number;
  expectedProgress: number;
  scheduleGap: number;
  onTime: number;
  budgetRatio: number;
  tasksDone: number;
  tasksTotal: number;
  signals: string[];
  risks: Risk[];
  decisions: { title: string; context: string; owner: string; due: string }[];
  asks: { ask: string; why: string; owner: string; due: string }[];
  blockers: { title: string; impact: string; owner: string }[];
  priorities: string[];
}

export interface Figure {
  label: string;
  value: string;
}

export interface ExecutiveReport {
  audience: "executive";
  headline: string;
  paragraph: string;
  rag: Rag;
  ragReason: string;
  decisions: { title: string; why: string; owner: string; by: string }[];
  figures: Figure[];
}

export interface ClientReport {
  audience: "client";
  greeting: string;
  progressSummary: string;
  progressPercent: number;
  milestones: { name: string; when: string; state: string }[];
  needs: { ask: string; why: string; by: string }[];
  nextNote: string;
}

export interface TeamReport {
  audience: "team";
  focus: string;
  tasks: { title: string; owner: string; priority: string; due: string; state: string }[];
  blockers: { title: string; impact: string; owner: string }[];
  priorities: string[];
}

export type ReportContent = ExecutiveReport | ClientReport | TeamReport;

export interface ReportRecord {
  id: string;
  batchId: string;
  projectId: string;
  projectName: string;
  client: string;
  audience: Audience;
  createdAt: string;
  updatedAt: string;
  status: ReportStatus;
  wording: ProviderId;
  wordingNote: string;
  content: ReportContent;
}

export interface DraftRecord {
  id: string;
  reportId: string;
  projectId: string;
  projectName: string;
  audience: Audience;
  to: string[];
  subject: string;
  body: string;
  createdAt: string;
  channel: "mock" | "gmail";
  gmailDraftId?: string;
  status: "draft";
}

export interface IntegrationStatus {
  ai: { provider: ProviderId; model: string | null; detail: string };
  sheets: { mode: "mock" | "live"; detail: string };
  gmail: { mode: "mock" | "live"; detail: string };
  csv: { mode: "ready"; detail: string };
}

export interface Studio {
  name: string;
  product: string;
  pm: string;
  role: string;
}

export interface AuditEvent {
  id: string;
  at: string;
  action: string;
  actor: string;
  detail: Record<string, string | number | boolean | null>;
}

export interface AccessState {
  persistence: "demo" | "postgres";
  auth: "off" | "on";
  role: "viewer" | "admin";
  canWrite: boolean;
  notice: string;
}

export interface WorkspacePayload {
  studio: Studio;
  projects: Project[];
  reports: ReportRecord[];
  drafts: DraftRecord[];
  audit: AuditEvent[];
  access: AccessState;
  integrations: IntegrationStatus;
  generatedAt: string;
}
