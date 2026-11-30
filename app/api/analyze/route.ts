import { fail, readJson } from "@/lib/http";
import { analyzeSavedProject } from "@/lib/reporting";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await readJson(request);
    const projectId = typeof body.projectId === "string" ? body.projectId : "";
    return Response.json({ analysis: analyzeSavedProject(projectId) });
  } catch (error) {
    return fail(error);
  }
}
