import { syncSchema } from "@/lib/api-schemas";
import { actorFor, guardRequest } from "@/lib/guard";
import { fail, parseBody, readJson } from "@/lib/http";
import { appendAudit, syncWorkspace, workspacePayload } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    guardRequest(request, "write");
    const body = parseBody(syncSchema, await readJson(request));
    await syncWorkspace(body);
    await appendAudit({ action: "workspace_sync", actor: actorFor(request), detail: { reports: body.reports?.length ?? 0 } });
    return Response.json(await workspacePayload());
  } catch (error) {
    return fail(error);
  }
}
