import { draftSchema, idSchema } from "@/lib/api-schemas";
import { actorFor, guardRequest } from "@/lib/guard";
import { fail, parseBody, readJson } from "@/lib/http";
import { createDraftForReport, reviewReport } from "@/lib/reporting";
import { appendAudit, workspacePayload } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    guardRequest(request, "write");
    const { id } = await context.params;
    const reportId = parseBody(idSchema, id);
    const body = parseBody(draftSchema, await readJson(request));
    if (body.content) await reviewReport(reportId, body.content);
    const draft = await createDraftForReport(reportId, {
      approved: body.approved,
      to: body.to,
      subject: body.subject,
    });
    await appendAudit({
      action: "draft_create",
      actor: actorFor(request),
      detail: { reportId, audience: draft.audience, channel: draft.channel },
    });
    return Response.json({ draft, emailed: false, workspace: await workspacePayload() });
  } catch (error) {
    return fail(error);
  }
}
