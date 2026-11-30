import { fail, readJson } from "@/lib/http";
import { createDraftForReport, reviewReport } from "@/lib/reporting";
import { workspacePayload } from "@/lib/store";
import type { ReportContent } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await readJson(request);
    if (body.content && typeof body.content === "object") {
      reviewReport(id, body.content as ReportContent);
    }
    const to = Array.isArray(body.to) ? body.to.map(String) : undefined;
    const draft = await createDraftForReport(id, {
      approved: body.approved === true,
      to,
      subject: typeof body.subject === "string" ? body.subject : undefined,
    });
    return Response.json({ draft, emailed: false, workspace: workspacePayload() });
  } catch (error) {
    return fail(error);
  }
}
