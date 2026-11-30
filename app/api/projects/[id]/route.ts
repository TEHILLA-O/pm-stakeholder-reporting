import { fail } from "@/lib/http";
import { getProject } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const project = getProject(id);
    if (!project) return fail(new Error("That project is not in the portfolio."));
    return Response.json({ project });
  } catch (error) {
    return fail(error);
  }
}
