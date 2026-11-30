import { idSchema, reviewSchema } from "@/lib/api-schemas";
import { actorFor, guardRequest } from "@/lib/guard";
import { fail, parseBody, readJson } from "@/lib/http";
import { reviewReport } from "@/lib/reporting";
import { appendAudit, getReport, workspacePayload } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    guardRequest(request, "read");
    const { id } = await context.params;
    const reportId = parseBody(idSchema, id);
    const report = await getReport(reportId);
    if (!report) return fail(new Error("That report is not in the history."));
    return Response.json({ report });
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    guardRequest(request, "write");
    const { id } = await context.params;
    const reportId = parseBody(idSchema, id);
    const body = parseBody(reviewSchema, await readJson(request));
    const report = await reviewReport(reportId, body.content);
    await appendAudit({ action: "report_review", actor: actorFor(request), detail: { reportId, audience: report.audience } });
    return Response.json({ report, workspace: await workspacePayload() });
  } catch (error) {
    return fail(error);
  }
}
