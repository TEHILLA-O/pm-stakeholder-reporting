import { analyzeSchema } from "@/lib/api-schemas";
import { guardRequest } from "@/lib/guard";
import { fail, parseBody, readJson } from "@/lib/http";
import { analyzeSavedProject } from "@/lib/reporting";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    guardRequest(request, "read");
    const body = parseBody(analyzeSchema, await readJson(request));
    return Response.json({ analysis: await analyzeSavedProject(body.projectId) });
  } catch (error) {
    return fail(error);
  }
}
