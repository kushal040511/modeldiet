import { z } from "zod";

export const TASK_TYPES = [
  "chat",
  "classification_extraction",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic_multi_step",
] as const;

export const QUALITY_REQUIREMENTS = [
  "must_stay_frontier",
  "good_enough",
  "cheapest_that_works",
] as const;

export const taskTypeSchema = z.enum(TASK_TYPES);
export const qualityRequirementSchema = z.enum(QUALITY_REQUIREMENTS);

export type TaskType = z.infer<typeof taskTypeSchema>;
export type QualityRequirement = z.infer<typeof qualityRequirementSchema>;

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  chat: "Chat",
  classification_extraction: "Classification/extraction",
  summarisation: "Summarisation",
  code_generation: "Code generation",
  rag_qa: "RAG/Q&A",
  agentic_multi_step: "Agentic/multi-step",
};

export const QUALITY_REQUIREMENT_LABELS: Record<QualityRequirement, string> = {
  must_stay_frontier: "Must stay frontier",
  good_enough: "Good enough is fine",
  cheapest_that_works: "Cheapest that works",
};

/** A fraction of the whole: 0.4 means 40%. */
const shareSchema = z.number().min(0).max(1);

export const workloadLineSchema = z.object({
  // The pricing catalog will narrow these two to the models we support.
  provider: z.string().trim().min(1),
  model: z.string().trim().min(1),

  requestsPerMonth: z.number().int().positive(),
  avgInputTokens: z.number().int().positive(),
  avgOutputTokens: z.number().int().nonnegative(),

  taskType: taskTypeSchema,
  qualityRequirement: qualityRequirementSchema,

  /** Share of input tokens that repeat on every request. Drives the caching math. */
  repeatedPrefixShare: shareSchema,
  /** Share of requests that can wait up to 24 hours. Drives the batch math. */
  batchableShare: shareSchema,
});

export type WorkloadLine = z.infer<typeof workloadLineSchema>;
