import { buildPipeline, type Pipeline } from "@/lib/analysis";
import { providerLabel } from "@/lib/format";
import { outbound } from "@/lib/outbound";
import { narrativeSchema, type Narrative } from "@/lib/schema";
import { findHyphens, sanitizeCopy, sanitizeDeep } from "@/lib/sanitize";
import type { Project, ProviderId } from "@/lib/types";

export interface ProviderChoice {
  id: ProviderId;
  model: string | null;
  detail: string;
}

export function detectProvider(): ProviderChoice {
  const gemini = Boolean(process.env.GEMINI_API_KEY);
  const groq = Boolean(process.env.GROQ_API_KEY);
  const openai = Boolean(process.env.OPENAI_API_KEY);
  const preferred = process.env.AI_PROVIDER;
  const available = (id: ProviderId) => {
    if (id === "gemini") return gemini;
    if (id === "groq") return groq;
    if (id === "openai") return openai;
    return true;
  };
  const requested =
    preferred === "gemini" || preferred === "groq" || preferred === "openai" || preferred === "rules"
      ? preferred
      : null;
  const order: ProviderId[] = requested
    ? [requested, "gemini", "groq", "openai", "rules"]
    : ["gemini", "groq", "openai", "rules"];
  const id = order.find(available) ?? "rules";
  const fallbackNote =
    requested && requested !== id ? " The provider you asked for has no key, so this path is in use instead." : "";
  if (id === "gemini") {
    return {
      id,
      model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
      detail: `Gemini is ready. It rewrites wording only.${fallbackNote}`,
    };
  }
  if (id === "groq") {
    return {
      id,
      model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
      detail: `Groq is ready. It rewrites wording only.${fallbackNote}`,
    };
  }
  if (id === "openai") {
    return {
      id,
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      detail: `OpenAI is ready. It rewrites wording only.${fallbackNote}`,
    };
  }
  return {
    id: "rules",
    model: null,
    detail: `No model key is set. Wording comes from the rules engine.${fallbackNote}`,
  };
}

export function parseModelJson(text: string): unknown {
  const trimmed = text.trim().replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
  return JSON.parse(trimmed);
}

function factSheet(project: Project, pipeline: Pipeline) {
  return {
    project: project.name,
    client: project.client,
    progress: project.progress,
    rag: pipeline.analysis.rag,
    tasksDone: pipeline.analysis.tasksDone,
    tasksTotal: pipeline.analysis.tasksTotal,
    reasons: pipeline.analysis.ragReason,
    decisions: pipeline.analysis.decisions.map((decision) => decision.title),
    asks: pipeline.analysis.asks.map((ask) => ask.ask),
    blockers: pipeline.analysis.blockers.map((blocker) => `${blocker.title}: ${blocker.impact}`),
    priorities: pipeline.team.priorities,
    current: {
      headline: pipeline.executive.headline,
      paragraph: pipeline.executive.paragraph,
      clientSummary: pipeline.client.progressSummary,
      clientNextNote: pipeline.client.nextNote,
      teamFocus: pipeline.team.focus,
    },
  };
}

function promptFor(project: Project, pipeline: Pipeline): string {
  return [
    "Rewrite the wording of a project update. Return JSON only.",
    "Do not add people, dates, money, or decisions that are not in the facts.",
    "Do not use a hyphen or a dash in any string.",
    "Keep the same number of priorities.",
    "The executive paragraph is one paragraph.",
    "Keys: analysisSummary, ragReason, executiveHeadline, executiveParagraph, clientSummary, clientNextNote, teamFocus, priorities.",
    JSON.stringify(factSheet(project, pipeline)),
  ].join("\n");
}

async function complete(choice: ProviderChoice, prompt: string): Promise<string> {
  if (!choice.model) throw new Error("No model is configured.");
  if (choice.id === "gemini") {
    const response = await outbound(
      `https://generativelanguage.googleapis.com/v1beta/models/${choice.model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY ?? "",
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2, responseMimeType: "application/json" },
        }),
      },
      { timeoutMs: 20_000, attempts: 2 },
    );
    if (!response.ok) throw new Error(`Gemini returned ${response.status}.`);
    const data = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("") ?? "";
    if (!text) throw new Error("Gemini returned an empty reply.");
    return text;
  }

  const url =
    choice.id === "groq"
      ? "https://api.groq.com/openai/v1/chat/completions"
      : "https://api.openai.com/v1/chat/completions";
  const key = choice.id === "groq" ? process.env.GROQ_API_KEY : process.env.OPENAI_API_KEY;
  const response = await outbound(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key ?? ""}`,
    },
    body: JSON.stringify({
      model: choice.model,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: "You rewrite project updates. Return only JSON." },
        { role: "user", content: prompt },
      ],
    }),
  }, { timeoutMs: 20_000, attempts: 2 });
  if (!response.ok) throw new Error(`${providerLabel(choice.id)} returned ${response.status}.`);
  const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
  const text = data.choices?.[0]?.message?.content ?? "";
  if (!text) throw new Error(`${providerLabel(choice.id)} returned an empty reply.`);
  return text;
}

export function applyNarrative(pipeline: Pipeline, narrative: Narrative): Pipeline {
  const next = structuredClone(pipeline);
  next.analysis.summary = sanitizeCopy(narrative.analysisSummary);
  next.analysis.ragReason = sanitizeCopy(narrative.ragReason);
  next.executive.headline = sanitizeCopy(narrative.executiveHeadline);
  next.executive.paragraph = sanitizeCopy(narrative.executiveParagraph).replace(/\s+/g, " ");
  next.executive.ragReason = next.analysis.ragReason;
  next.client.progressSummary = sanitizeCopy(narrative.clientSummary);
  next.client.nextNote = sanitizeCopy(narrative.clientNextNote);
  next.team.focus = sanitizeCopy(narrative.teamFocus);
  if (narrative.priorities.length === next.team.priorities.length) {
    next.team.priorities = narrative.priorities.map((priority) => sanitizeCopy(priority));
    next.analysis.priorities = next.team.priorities;
  }
  return next;
}

export async function composePipeline(project: Project, now = new Date()): Promise<{
  pipeline: Pipeline;
  wording: ProviderId;
  wordingNote: string;
}> {
  const pipeline = buildPipeline(project, now);
  const choice = detectProvider();
  if (choice.id === "rules") {
    return {
      pipeline,
      wording: "rules",
      wordingNote: "The rules engine wrote this report from the project record.",
    };
  }
  try {
    const raw = await complete(choice, promptFor(project, pipeline));
    const parsed = narrativeSchema.safeParse(sanitizeDeep(parseModelJson(raw)));
    if (!parsed.success) throw new Error("schema");
    const polished = applyNarrative(pipeline, parsed.data);
    polished.analysis.rag = pipeline.analysis.rag;
    polished.executive.rag = pipeline.analysis.rag;
    if (findHyphens(polished.executive).length > 0 || findHyphens(polished.client).length > 0) {
      throw new Error("hyphen");
    }
    return {
      pipeline: polished,
      wording: choice.id,
      wordingNote: `${providerLabel(choice.id)} wrote the wording. Status and lists come from the project record.`,
    };
  } catch {
    return {
      pipeline,
      wording: "rules",
      wordingNote: "The model reply could not be used, so the rules engine wrote this report.",
    };
  }
}
