import { fail, readJson } from "@/lib/http";
import { reviewReport } from "@/lib/reporting";
import { getReport, workspacePayload } from "@/lib/store";
import type { ReportContent } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const report = getReport(id);
    if (!report) return fail(new Error("That report is not in the history."));
    return Response.json({ report });
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await readJson(request);
    const report = reviewReport(id, body.content as ReportContent);
    return Response.json({ report, workspace: workspacePayload() });
  } catch (error) {
    return fail(error);
  }
}
