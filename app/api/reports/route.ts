import { fail } from "@/lib/http";
import { listReports } from "@/lib/store";

export const dynamic = "force-dynamic";

export function GET() {
  try {
    return Response.json({ reports: listReports() });
  } catch (error) {
    return fail(error);
  }
}
