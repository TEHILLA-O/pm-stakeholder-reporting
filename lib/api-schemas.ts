import { z } from "zod";

import { reportContentSchema } from "@/lib/schema";

export const projectIdSchema = z.string().regex(/^[A-Za-z0-9]{1,80}$/);

export const generateSchema = z.object({
  projectId: z.union([projectIdSchema, z.literal("all")]).optional(),
});

export const analyzeSchema = z.object({
  projectId: projectIdSchema,
});

export const csvSchema = z.object({
  csv: z
    .string()
    .min(1)
    .max(200_000)
    .refine((value) => !/[\u0000-\u0008]/.test(value), "The file is not a CSV."),
});

export const reviewSchema = z.object({
  content: reportContentSchema,
});

export const draftSchema = z.object({
  approved: z.boolean(),
  content: reportContentSchema.optional(),
  to: z.array(z.string().email()).max(10).optional(),
  subject: z.string().max(180).optional(),
});

export const pipelineSchema = z.object({
  projectId: z.union([projectIdSchema, z.literal("all")]).optional(),
});

export const loginSchema = z.object({
  password: z.string().min(1).max(200),
  next: z.string().max(200).optional(),
});

export const syncSchema = z.object({
  projects: z.array(z.unknown()).max(50).optional(),
  reports: z.array(z.unknown()).max(200).optional(),
  drafts: z.array(z.unknown()).max(200).optional(),
});

export const idSchema = projectIdSchema;
