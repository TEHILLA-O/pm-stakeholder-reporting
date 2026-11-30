import { fail, readJson } from "@/lib/http";
import { generateAll, generateReports } from "@/lib/reporting";
import { workspacePayload } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await readJson(request);
    const projectId = typeof body.projectId === "string" ? body.projectId : "";
    if (!projectId || projectId === "all") {
      const batches = await generateAll();
      return Response.json({ batches, emailed: false, workspace: workspacePayload() });
    }
    const result = await generateReports(projectId);
    return Response.json({ ...result, emailed: false, workspace: workspacePayload() });
  } catch (error) {
    return fail(error);
  }
}
