import { csvSchema } from "@/lib/api-schemas";
import { actorFor, guardRequest } from "@/lib/guard";
import { fail, parseBody, readJson } from "@/lib/http";
import { appendAudit, importCsvText, workspacePayload } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    guardRequest(request, "write");
    const body = parseBody(csvSchema, await readJson(request));
    const result = await importCsvText(body.csv);
    await appendAudit({
      action: "csv_import",
      actor: actorFor(request),
      detail: { projects: result.projects.length, warnings: result.warnings.length },
    });
    return Response.json({ ...result, workspace: await workspacePayload() });
  } catch (error) {
    return fail(error);
  }
}
