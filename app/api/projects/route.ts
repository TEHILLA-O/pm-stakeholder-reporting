import { fail } from "@/lib/http";
import { guardRequest } from "@/lib/guard";
import { listProjects } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    guardRequest(request, "read");
    return Response.json({ projects: await listProjects() });
  } catch (error) {
    return fail(error);
  }
}
