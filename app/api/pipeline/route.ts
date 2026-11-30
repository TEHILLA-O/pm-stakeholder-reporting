import { fail, readJson } from "@/lib/http";
import { generateAll, generateReports } from "@/lib/reporting";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await readJson(request);
    const projectId = typeof body.projectId === "string" ? body.projectId : "all";
    const batches = !projectId || projectId === "all" ? await generateAll() : [await generateReports(projectId)];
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
