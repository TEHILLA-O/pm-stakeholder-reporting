import { fail, readJson } from "@/lib/http";
import { importCsvText, workspacePayload } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await readJson(request);
    const csv = typeof body.csv === "string" ? body.csv : "";
    if (!csv.trim()) return fail(new Error("Paste or upload a CSV first."));
    const result = importCsvText(csv);
    return Response.json({ ...result, workspace: workspacePayload() });
  } catch (error) {
    return fail(error);
  }
}
