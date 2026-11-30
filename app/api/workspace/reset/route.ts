import { fail } from "@/lib/http";
import { resetStore, workspacePayload } from "@/lib/store";

export const dynamic = "force-dynamic";

export function POST() {
  try {
    resetStore();
    return Response.json(workspacePayload());
  } catch (error) {
    return fail(error);
  }
}
