import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";

import { handleMcp } from "@/lib/mcp";
import { createDraftForReport, generateReports } from "@/lib/reporting";
import { getReport, listDrafts, listReports, resetStore } from "@/lib/store";

const NOW = new Date("2026-11-30T12:00:00Z");

beforeEach(async () => {
  await resetStore(NOW);
});

describe("report pipeline", () => {
  it("stores three audience reports and never marks a draft as sent", async () => {
    const before = (await listReports()).length;
    const result = await generateReports("keel", NOW);
    expect(result.wording).toBe("rules");
    expect(result.reports.map((report) => report.audience).sort()).toEqual(["client", "executive", "team"]);
    expect((await listReports()).length).toBe(before + 3);
    expect(result.analysis.rag).toBe("green");

    const executive = result.reports.find((report) => report.audience === "executive");
    if (!executive) throw new Error("missing executive report");
    await expect(createDraftForReport(executive.id, { approved: false }, NOW)).rejects.toThrow(/approve/);
    expect((await listDrafts()).some((draft) => draft.reportId === executive.id)).toBe(false);

    const draft = await createDraftForReport(
      executive.id,
      { approved: true, to: ["imani.cole@harbourpine.example"] },
      NOW,
    );
    expect(draft.status).toBe("draft");
    expect(draft.channel).toBe("mock");
    expect(draft.gmailDraftId).toBeUndefined();
    expect(draft.body).toContain("not sent automatically");
    expect((await getReport(executive.id))?.status).toBe("draft_created");
    expect(Object.keys(draft)).not.toContain("sentAt");
  });
});

describe("mcp", () => {
  it("lists tools and can analyse a project without sending mail", async () => {
    const listed = await handleMcp({ jsonrpc: "2.0", id: 1, method: "tools/list" });
    const body = listed.body as { result: { tools: Array<{ name: string }> } };
    const names = body.result.tools.map((tool) => tool.name);
    expect(names).toEqual([
      "list_projects",
      "get_project",
      "analyze_project",
      "generate_reports",
      "list_reports",
      "create_draft",
    ]);

    const analysed = await handleMcp({
      jsonrpc: "2.0",
      id: 2,
      method: "tools/call",
      params: { name: "analyze_project", arguments: { projectId: "civic" } },
    });
    const payload = analysed.body as { result: { content: Array<{ text: string }> } };
    const analysis = JSON.parse(payload.result.content[0].text) as { rag: string };
    expect(analysis.rag).toBe("red");

    const refused = await handleMcp({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: { name: "create_draft", arguments: { reportId: "seedcivicexecutive", approved: false } },
    });
    const error = refused.body as { error: { message: string } };
    expect(error.error.message).toMatch(/approve/);
  });
});

describe("n8n workflow", () => {
  it("imports as an inactive generate step and does not send mail", () => {
    const file = JSON.parse(readFileSync(new URL("../n8n/workflow.json", import.meta.url), "utf8")) as {
      active: boolean;
      nodes: Array<{ type: string }>;
    };
    expect(file.active).toBe(false);
    const types = file.nodes.map((node) => node.type);
    expect(types).toContain("n8n-nodes-base.httpRequest");
    expect(types.some((type) => /gmail|emailSend|sendMail/i.test(type))).toBe(false);
  });
});
