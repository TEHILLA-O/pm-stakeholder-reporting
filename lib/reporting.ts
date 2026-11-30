import { analyzeProject } from "@/lib/analysis";
import { composePipeline } from "@/lib/ai";
import {
  assertApproved,
  buildEmailBody,
  defaultRecipients,
  draftSubject,
} from "@/lib/draft-copy";
import { createGmailDraft, gmailConfigured } from "@/lib/gmail";
import { reportContentSchema } from "@/lib/schema";
import { sanitizeDeep } from "@/lib/sanitize";
import { addDraft, getProject, getReport, listProjects, saveReports, updateReport } from "@/lib/store";
import type { DraftRecord, ReportContent, ReportRecord } from "@/lib/types";

export function rid(prefix: string): string {
  return prefix + crypto.randomUUID().replace(/-/g, "");
}

export async function requireProject(id: string) {
  const project = await getProject(id);
  if (!project) throw new Error("That project is not in the portfolio.");
  return project;
}

export async function analyzeSavedProject(id: string, now = new Date()) {
  return analyzeProject(await requireProject(id), now);
}

export async function generateReports(projectId: string, now = new Date()) {
  const project = await requireProject(projectId);
  const composed = await composePipeline(project, now);
  const batchId = rid("b");
  const createdAt = now.toISOString();
  const reports: ReportRecord[] = [composed.pipeline.executive, composed.pipeline.client, composed.pipeline.team].map(
    (content) => ({
      id: rid("r"),
      batchId,
      projectId: project.id,
      projectName: project.name,
      client: project.client,
      audience: content.audience,
      createdAt,
      updatedAt: createdAt,
      status: "generated" as const,
      wording: composed.wording,
      wordingNote: composed.wordingNote,
      content,
    }),
  );
  await saveReports(reports);
  return { reports, analysis: composed.pipeline.analysis, wording: composed.wording, wordingNote: composed.wordingNote };
}

export async function generateAll(now = new Date()) {
  const batches = [];
  for (const project of await listProjects()) {
    batches.push(await generateReports(project.id, now));
  }
  return batches;
}

export async function reviewReport(id: string, content: ReportContent): Promise<ReportRecord> {
  const parsed = reportContentSchema.safeParse(content);
  if (!parsed.success) throw new Error("The report could not be saved. Check the fields and try again.");
  return updateReport(id, {
    content: sanitizeDeep(parsed.data),
    status: "reviewed",
    updatedAt: new Date().toISOString(),
  });
}

export async function createDraftForReport(
  id: string,
  input: { approved: boolean; to?: string[]; subject?: string },
  now = new Date(),
): Promise<DraftRecord> {
  assertApproved(input.approved);
  const report = await getReport(id);
  if (!report) throw new Error("That report is not in the history.");
  const project = await requireProject(report.projectId);
  const recipients = (input.to && input.to.length > 0 ? input.to : defaultRecipients(project, report.audience))
    .map((email) => email.trim())
    .filter(Boolean);
  if (recipients.length === 0) throw new Error("Add at least one recipient.");
  const subject = (input.subject || draftSubject(project, report.audience)).trim();
  const body = buildEmailBody(project, report.content, now);
  let channel: DraftRecord["channel"] = "mock";
  let gmailDraftId: string | undefined;
  if (gmailConfigured()) {
    const created = await createGmailDraft({ to: recipients, subject, body });
    channel = "gmail";
    gmailDraftId = created.id;
  }
  const draft: DraftRecord = {
    id: rid("d"),
    reportId: report.id,
    projectId: project.id,
    projectName: project.name,
    audience: report.audience,
    to: recipients,
    subject,
    body,
    createdAt: now.toISOString(),
    channel,
    gmailDraftId,
    status: "draft",
  };
  await addDraft(draft);
  await updateReport(report.id, { status: "draft_created", updatedAt: now.toISOString() });
  return draft;
}
