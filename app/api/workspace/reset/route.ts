import { actorFor, guardRequest } from "@/lib/guard";
import { fail } from "@/lib/http";
import { appendAudit, resetStore, workspacePayload } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    guardRequest(request, "write");
    await resetStore();
    await appendAudit({ action: "workspace_reset", actor: actorFor(request), detail: { restored: true } });
    return Response.json(await workspacePayload());
  } catch (error) {
    return fail(error);
  }
}
