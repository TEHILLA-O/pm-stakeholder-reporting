import { describe, expect, it } from "vitest";

import { analyzeProject, buildPipeline } from "@/lib/analysis";
import { applyNarrative, parseModelJson } from "@/lib/ai";
import { projectsFromCsv } from "@/lib/csv";
import { assertApproved, ApprovalError, buildEmailBody } from "@/lib/draft-copy";
import { narrativeSchema } from "@/lib/schema";
import { findHyphens, sanitizeCopy } from "@/lib/sanitize";
import { buildProjects } from "@/lib/seed";
import { portfolio, taskMix } from "@/lib/metrics";

const NOW = new Date("2026-11-30T12:00:00Z");

function project(id: string) {
  const found = buildProjects(NOW).find((item) => item.id === id);
  if (!found) throw new Error(`missing ${id}`);
  return found;
}

describe("stakeholder analysis", () => {
  it("marks the demo portfolio with a stable status for each engagement", () => {
    const expectRag: Record<string, string> = {
      keel: "green",
      lumen: "amber",
      orchard: "green",
      civic: "red",
      atelier: "green",
      fieldnote: "amber",
      copperline: "green",
      paperkite: "amber",
    };
    for (const [id, rag] of Object.entries(expectRag)) {
      expect(analyzeProject(project(id), NOW).rag, id).toBe(rag);
    }
  });

  it("writes one executive paragraph with the decision and the missed milestone", () => {
    const pipeline = buildPipeline(project("civic"), NOW);
    expect(pipeline.executive.paragraph.includes("\n")).toBe(false);
    expect(pipeline.executive.paragraph).toContain("off track");
    expect(pipeline.executive.paragraph).toContain("46 percent");
    expect(pipeline.executive.paragraph).toContain("Finance system connection");
    expect(pipeline.executive.paragraph).toContain("manual payment step");
    expect(pipeline.executive.decisions.length).toBeGreaterThan(0);
    expect(pipeline.client.needs.map((need) => need.ask)).toContain("Confirm the grant categories");
    expect(pipeline.team.blockers.length).toBe(2);
    expect(pipeline.team.tasks[0]?.title).toBe("Connect the council finance system");
    expect(pipeline.team.priorities.length).toBeGreaterThan(0);
    expect(pipeline.team.priorities.length).toBeLessThanOrEqual(3);
  });

  it("keeps every generated string free of dashes and hyphenated words", () => {
    const hits = buildProjects(NOW).flatMap((item) => findHyphens(buildPipeline(item, NOW), item.id));
    expect(hits).toEqual([]);
  });

  it("does not invent a client ask when the record has none", () => {
    const bare = project("atelier");
    bare.clientAsks = [];
    const pipeline = buildPipeline(bare, NOW);
    expect(pipeline.client.needs).toEqual([]);
    expect(pipeline.client.nextNote).toContain("Nothing is waiting on you");
  });

  it("rolls the portfolio up from the same records", () => {
    const projects = buildProjects(NOW);
    const mix = taskMix(projects);
    const totals = mix.done + mix.inProgress + mix.blocked + mix.todo;
    expect(totals).toBe(projects.reduce((sum, item) => sum + item.tasks.length, 0));
    const view = portfolio(projects, NOW);
    expect(view.current.tasksDone).toBe(mix.done);
    expect(view.current.tasksDone).toBeGreaterThan(view.prior.tasksDone);
    expect(view.current.progress).toBeGreaterThan(0);
    expect(view.current.budget).toBeGreaterThan(0);
    expect(view.current.budget).toBeLessThan(100);
  });
});

describe("wording safety", () => {
  it("turns dashes and hyphenated words into plain speech", () => {
    expect(sanitizeCopy("The work is on-time — really.")).toBe("The work is on time, really.");
    expect(findHyphens(sanitizeCopy("follow-up"))).toEqual([]);
  });

  it("keeps calculated status when a model rewrites the prose", () => {
    const pipeline = buildPipeline(project("keel"), NOW);
    const narrative = narrativeSchema.parse({
      analysisSummary: "Keel is moving, and the claims timeline is the live piece of work.",
      ragReason: "Progress, spend, and the calendar agree.",
      executiveHeadline: "Keel is on track",
      executiveParagraph: "Keel for Northwater Mutual is on track. Progress is 76 percent and the claims timeline is next.",
      clientSummary: "Keel is 76 percent complete and policy search is done.",
      clientNextNote: "The fee schedule is the only thing we need from you.",
      teamFocus: "No blockers are open. Finish the claims timeline.",
      priorities: pipeline.team.priorities.map((priority) => `Keep: ${priority}`),
    });
    const next = applyNarrative(pipeline, narrative);
    expect(next.executive.rag).toBe(pipeline.executive.rag);
    expect(next.executive.decisions).toEqual(pipeline.executive.decisions);
    expect(next.executive.paragraph).toContain("76 percent");
    expect(next.team.priorities[0]).toContain("Keep:");
  });

  it("reads fenced model JSON", () => {
    expect(parseModelJson('```json\n{"ok":true}\n```')).toEqual({ ok: true });
  });
});

describe("distribution guard", () => {
  it("refuses a draft that a person has not approved", () => {
    expect(() => assertApproved(false)).toThrow(ApprovalError);
    expect(() => assertApproved(false)).toThrow(/approve/);
  });

  it("states that the email was not sent", () => {
    const item = project("orchard");
    const body = buildEmailBody(item, buildPipeline(item, NOW).client, NOW);
    expect(body).toContain("not sent automatically");
    expect(body).toContain("What we need from you");
    expect(findHyphens(body)).toEqual([]);
    expect(body.toLowerCase()).not.toContain("\nsent:");
  });
});

describe("csv import", () => {
  it("adds a project from the documented columns", () => {
    const csv = [
      "project,client,client_email,client_contact,task,assignee,status,priority,due,progress,budget_planned,budget_spent",
      "Wren Library,Wren Trust,ada@wren.example,Ada Wren,Catalogue the reading room,Nora Blake,done,medium,2026-12-01,60,20000,8000",
      "Wren Library,Wren Trust,ada@wren.example,Ada Wren,Public hours page,Priya Raman,in progress,high,2026-12-20,60,20000,8000",
    ].join("\n");
    const { projects, warnings } = projectsFromCsv(csv, "csv", NOW);
    expect(warnings).toEqual([]);
    expect(projects).toHaveLength(1);
    expect(projects[0].id).toBe("csvwrenlibrary");
    expect(projects[0].tasks).toHaveLength(2);
    expect(projects[0].tasks[1].status).toBe("in_progress");
    expect(projects[0].source).toBe("csv");
    expect(analyzeProject(projects[0], NOW).tasksTotal).toBe(2);
  });

  it("rejects a file without the required columns", () => {
    expect(() => projectsFromCsv("name,notes\nOne,Two", "csv", NOW)).toThrow(/missing columns/);
  });
});
