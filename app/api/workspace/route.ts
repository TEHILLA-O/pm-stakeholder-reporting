import { fail } from "@/lib/http";
import { workspacePayload } from "@/lib/store";

export const dynamic = "force-dynamic";

export function GET() {
  try {
    return Response.json(workspacePayload());
  } catch (error) {
    return fail(error);
  }
}
