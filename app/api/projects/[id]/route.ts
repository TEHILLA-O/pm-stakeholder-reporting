import { fail } from "@/lib/http";
import { guardRequest } from "@/lib/guard";
import { idSchema } from "@/lib/api-schemas";
import { parseBody } from "@/lib/http";
import { getProject } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    guardRequest(request, "read");
    const { id } = await context.params;
    const projectId = parseBody(idSchema, id);
    const project = await getProject(projectId);
    if (!project) return fail(new Error("That project is not in the portfolio."));
    return Response.json({ project });
  } catch (error) {
    return fail(error);
  }
}
