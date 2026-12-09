import { analyzeSavedProject, createDraftForReport, generateReports } from "@/lib/reporting";
import { getProject, listProjects, listReports } from "@/lib/store";

interface JsonRpc {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: { name?: string; arguments?: Record<string, unknown> };
}

const TOOLS = [
  {
    name: "list_projects",
    description: "List the projects currently loaded, including the sample set and any CSV or Sheets imports.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "get_project",
    description: "Read one project, with tasks, milestones, decisions, and client asks.",
    inputSchema: {
      type: "object",
      properties: { projectId: { type: "string" } },
      required: ["projectId"],
    },
  },
  {
    name: "analyze_project",
    description: "Calculate status, risks, decisions, blockers, and priorities from the project record.",
    inputSchema: {
      type: "object",
      properties: { projectId: { type: "string" } },
      required: ["projectId"],
    },
  },
  {
    name: "generate_reports",
    description: "Write executive, client, and team reports for one project. Does not email anyone.",
    inputSchema: {
      type: "object",
      properties: { projectId: { type: "string" } },
      required: ["projectId"],
    },
  },
  {
    name: "list_reports",
    description: "List report history.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "create_draft",
    description: "Create an email draft after a person sets approved to true. Never sends the email.",
    inputSchema: {
      type: "object",
      properties: {
        reportId: { type: "string" },
        approved: { type: "boolean" },
        to: { type: "array", items: { type: "string" } },
        subject: { type: "string" },
      },
      required: ["reportId", "approved"],
    },
  },
];

function text(data: unknown) {
  return { content: [{ type: "text", text: JSON.stringify(data) }] };
}

export async function handleMcp(message: JsonRpc): Promise<{ status: number; body: unknown }> {
  const id = message.id ?? null;
  if (message.method === "notifications/initialized" || message.method === "notifications/cancelled") {
    return { status: 202, body: {} };
  }
  if (!message.method) {
    return { status: 400, body: { jsonrpc: "2.0", id, error: { code: -32600, message: "Missing method." } } };
  }
  if (message.method === "initialize") {
    return {
      status: 200,
      body: {
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: "2024-11-05",
          capabilities: { tools: {} },
          serverInfo: { name: "projecthub-stakeholder-reporting", version: "1.0.0" },
        },
      },
    };
  }
  if (message.method === "tools/list") {
    return { status: 200, body: { jsonrpc: "2.0", id, result: { tools: TOOLS } } };
  }
  if (message.method !== "tools/call") {
    return { status: 200, body: { jsonrpc: "2.0", id, error: { code: -32601, message: "Method not found." } } };
  }

  const name = message.params?.name;
  const args = message.params?.arguments ?? {};
  try {
    let result: unknown;
    if (name === "list_projects") {
      result = (await listProjects()).map((project) => ({
        id: project.id,
        name: project.name,
        client: project.client,
        phase: project.phase,
        progress: project.progress,
        source: project.source,
      }));
    } else if (name === "get_project") {
      const project = await getProject(String(args.projectId ?? ""));
      if (!project) throw new Error("That project is not in the portfolio.");
      result = project;
    } else if (name === "analyze_project") {
      result = await analyzeSavedProject(String(args.projectId ?? ""));
    } else if (name === "generate_reports") {
      result = await generateReports(String(args.projectId ?? ""));
    } else if (name === "list_reports") {
      result = (await listReports()).map((report) => ({
        id: report.id,
        projectId: report.projectId,
        projectName: report.projectName,
        audience: report.audience,
        status: report.status,
        createdAt: report.createdAt,
        wording: report.wording,
      }));
    } else if (name === "create_draft") {
      result = await createDraftForReport(String(args.reportId ?? ""), {
        approved: args.approved === true,
        to: Array.isArray(args.to) ? args.to.map(String) : undefined,
        subject: typeof args.subject === "string" ? args.subject : undefined,
      });
    } else {
      return { status: 200, body: { jsonrpc: "2.0", id, error: { code: -32602, message: "Unknown tool." } } };
    }
    return { status: 200, body: { jsonrpc: "2.0", id, result: text(result) } };
  } catch (error) {
    const messageText = error instanceof Error ? error.message : "The tool failed.";
    return { status: 200, body: { jsonrpc: "2.0", id, error: { code: -32000, message: messageText } } };
  }
}
