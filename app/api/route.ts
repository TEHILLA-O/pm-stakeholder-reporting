import { apiDocs } from "@/lib/api-docs";

export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(apiDocs);
}
