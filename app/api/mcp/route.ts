import { guardMcp } from "@/lib/guard";
import { fail } from "@/lib/http";
import { handleMcp } from "@/lib/mcp";
import { appendAudit } from "@/lib/store";
import { apiKeyMatches } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const message = (await request.json().catch(() => ({}))) as { method?: string; params?: { name?: string } };
    const tool = message.method === "tools/call" ? message.params?.name : undefined;
    guardMcp(request, tool);
    const result = await handleMcp(message);
    if (tool === "generate_reports" || tool === "create_draft") {
      await appendAudit({
        action: tool,
        actor: apiKeyMatches(request) ? "api_key" : "anonymous",
        detail: { tool },
      });
    }
    return Response.json(result.body, { status: result.status });
  } catch (error) {
    return fail(error);
  }
}
