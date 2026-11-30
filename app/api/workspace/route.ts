import { guardRequest } from "@/lib/guard";
import { fail } from "@/lib/http";
import { workspacePayload } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    guardRequest(request, "read");
    return Response.json(await workspacePayload());
  } catch (error) {
    return fail(error);
  }
}
