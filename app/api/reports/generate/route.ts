import { generateSchema } from "@/lib/api-schemas";
import { actorFor, guardRequest } from "@/lib/guard";
import { fail, parseBody, readJson } from "@/lib/http";
import { generateAll, generateReports } from "@/lib/reporting";
import { appendAudit, workspacePayload } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    guardRequest(request, "write");
    const body = parseBody(generateSchema, await readJson(request));
    const projectId = body.projectId || "all";
    if (projectId === "all") {
      const batches = await generateAll();
      await appendAudit({ action: "report_generate", actor: actorFor(request), detail: { projectId: "all", batches: batches.length } });
      return Response.json({ batches, emailed: false, workspace: await workspacePayload() });
    }
    const result = await generateReports(projectId);
    await appendAudit({ action: "report_generate", actor: actorFor(request), detail: { projectId } });
    return Response.json({ ...result, emailed: false, workspace: await workspacePayload() });
  } catch (error) {
    return fail(error);
  }
}
