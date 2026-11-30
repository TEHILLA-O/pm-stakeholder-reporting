import { guardRequest } from "@/lib/guard";
import { fail } from "@/lib/http";
import { listReports } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    guardRequest(request, "read");
    return Response.json({ reports: await listReports() });
  } catch (error) {
    return fail(error);
  }
}
