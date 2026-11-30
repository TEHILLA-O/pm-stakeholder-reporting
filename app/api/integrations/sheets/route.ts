import { actorFor, guardRequest } from "@/lib/guard";
import { fail } from "@/lib/http";
import { fetchSheetProjects, sheetsConfigured, sheetsDetail } from "@/lib/sheets";
import { addProjects, appendAudit, workspacePayload } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    guardRequest(request, "write");
    if (!sheetsConfigured()) return fail(new Error(sheetsDetail()));
    const projects = await fetchSheetProjects();
    await addProjects(projects);
    await appendAudit({ action: "sheets_refresh", actor: actorFor(request), detail: { projects: projects.length } });
    return Response.json({ projects, workspace: await workspacePayload() });
  } catch (error) {
    return fail(error);
  }
}
