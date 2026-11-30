import { pipelineSchema } from "@/lib/api-schemas";
import { actorFor, guardRequest } from "@/lib/guard";
import { fail, parseBody, readJson } from "@/lib/http";
import { generateAll, generateReports } from "@/lib/reporting";
import { appendAudit } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    guardRequest(request, "write");
    const body = parseBody(pipelineSchema, await readJson(request));
    const projectId = body.projectId || "all";
    const batches = projectId === "all" ? await generateAll() : [await generateReports(projectId)];
    await appendAudit({ action: "report_generate", actor: actorFor(request), detail: { projectId, via: "pipeline" } });
    return Response.json({
      emailed: false,
      drafted: false,
      batches: batches.map((batch) => ({
        wording: batch.wording,
        wordingNote: batch.wordingNote,
        analysis: batch.analysis,
        reports: batch.reports,
      })),
    });
  } catch (error) {
    return fail(error);
  }
}
