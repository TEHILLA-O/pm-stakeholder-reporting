import { handleMcp } from "@/lib/mcp";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const message = await request.json().catch(() => ({}));
  const result = await handleMcp(message);
  return Response.json(result.body, { status: result.status });
}
