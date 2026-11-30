import { apiDocs } from "@/lib/api-docs";
import { guardRequest } from "@/lib/guard";
import { fail } from "@/lib/http";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  try {
    guardRequest(request, "read");
    return Response.json(apiDocs);
  } catch (error) {
    return fail(error);
  }
}
