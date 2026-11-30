import { z } from "zod";

export const narrativeSchema = z.object({
  analysisSummary: z.string().min(24),
  ragReason: z.string().min(8),
  executiveHeadline: z.string().min(4),
  executiveParagraph: z.string().min(40),
  clientSummary: z.string().min(20),
  clientNextNote: z.string().min(8),
  teamFocus: z.string().min(8),
  priorities: z.array(z.string().min(3)).min(1).max(4),
});

export type Narrative = z.infer<typeof narrativeSchema>;

export const executiveContentSchema = z.object({
  audience: z.literal("executive"),
  headline: z.string().min(1),
  paragraph: z.string().min(1),
  rag: z.enum(["green", "amber", "red"]),
  ragReason: z.string(),
  decisions: z.array(
    z.object({
      title: z.string(),
      why: z.string(),
      owner: z.string(),
      by: z.string(),
    }),
  ),
  figures: z.array(z.object({ label: z.string(), value: z.string() })),
});

export const clientContentSchema = z.object({
  audience: z.literal("client"),
  greeting: z.string(),
  progressSummary: z.string(),
  progressPercent: z.number(),
  milestones: z.array(z.object({ name: z.string(), when: z.string(), state: z.string() })),
  needs: z.array(z.object({ ask: z.string(), why: z.string(), by: z.string() })),
  nextNote: z.string(),
});

export const teamContentSchema = z.object({
  audience: z.literal("team"),
  focus: z.string(),
  tasks: z.array(
    z.object({
      title: z.string(),
      owner: z.string(),
      priority: z.string(),
      due: z.string(),
      state: z.string(),
    }),
  ),
  blockers: z.array(z.object({ title: z.string(), impact: z.string(), owner: z.string() })),
  priorities: z.array(z.string()),
});

export const reportContentSchema = z.discriminatedUnion("audience", [
  executiveContentSchema,
  clientContentSchema,
  teamContentSchema,
]);
