import { fail, readJson } from "@/lib/http";
import { syncWorkspace } from "@/lib/store";
import type { DraftRecord, Project, ReportRecord } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await readJson(request);
    return Response.json(
      syncWorkspace({
        projects: Array.isArray(body.projects) ? (body.projects as Project[]) : [],
        reports: Array.isArray(body.reports) ? (body.reports as ReportRecord[]) : [],
        drafts: Array.isArray(body.drafts) ? (body.drafts as DraftRecord[]) : [],
      }),
    );
  } catch (error) {
    return fail(error);
  }
}
