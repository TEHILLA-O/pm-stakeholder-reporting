import { fail } from "@/lib/http";
import { fetchSheetProjects, sheetsConfigured, sheetsDetail } from "@/lib/sheets";
import { addProjects, workspacePayload } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    if (!sheetsConfigured()) return fail(new Error(sheetsDetail()));
    const projects = await fetchSheetProjects();
    addProjects(projects);
    return Response.json({ projects, workspace: workspacePayload() });
  } catch (error) {
    return fail(error);
  }
}
