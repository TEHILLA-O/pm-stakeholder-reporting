import { fail } from "@/lib/http";
import { listProjects } from "@/lib/store";

export const dynamic = "force-dynamic";

export function GET() {
  try {
    return Response.json({ projects: listProjects() });
  } catch (error) {
    return fail(error);
  }
}
