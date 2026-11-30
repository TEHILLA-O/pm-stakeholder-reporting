import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

export function GET() {
  const file = path.join(process.cwd(), "n8n", "workflow.json");
  const body = fs.readFileSync(file, "utf8");
  return new Response(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": "attachment; filename=stakeholder-reporting.workflow.json",
    },
  });
}
