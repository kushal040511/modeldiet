import { CATALOG } from "@/lib/pricing/catalog";
import {
  workloadLineSchema,
  type QualityRequirement,
  type TaskType,
  type WorkloadLine,
} from "@/lib/workload/schema";

/** What the form holds: numbers stay as typed text until they're validated. */
export interface LineDraft {
  provider: string;
  model: string;
  requestsPerMonth: string;
  avgInputTokens: string;
  avgOutputTokens: string;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  /** 0 to 100 in the form; stored as 0 to 1 in a workload line. */
  repeatedPrefixPercent: string;
  batchablePercent: string;
}

export type DraftField = keyof LineDraft;
export type DraftErrors = Partial<Record<DraftField, string>>;

export const MAX_LINES = 10;

/** Accepts "40,000" and "40 000" as well as "40000". */
function toNumber(text: string): number {
  const cleaned = text.replace(/[,\s_]/g, "");
  return cleaned === "" ? Number.NaN : Number(cleaned);
}

function wholeNumber(text: string, min: number, label: string): string | undefined {
  const value = toNumber(text);
  if (!Number.isFinite(value)) return `Enter ${label}.`;
  if (!Number.isInteger(value)) return "Use a whole number.";
  if (value < min) return min === 0 ? "Can't be negative." : "Must be at least 1.";
  return undefined;
}

function percent(text: string): string | undefined {
  const value = toNumber(text);
  if (!Number.isFinite(value)) return "Enter a percentage from 0 to 100.";
  if (value < 0 || value > 100) return "Must be between 0 and 100.";
  return undefined;
}

export function validateDraft(draft: LineDraft): DraftErrors {
  const errors: DraftErrors = {
    requestsPerMonth: wholeNumber(draft.requestsPerMonth, 1, "requests per month"),
    avgInputTokens: wholeNumber(draft.avgInputTokens, 1, "input tokens per request"),
    avgOutputTokens: wholeNumber(draft.avgOutputTokens, 0, "output tokens per request"),
    repeatedPrefixPercent: percent(draft.repeatedPrefixPercent),
    batchablePercent: percent(draft.batchablePercent),
  };
  if (!CATALOG.some((m) => m.provider === draft.provider && m.id === draft.model)) {
    errors.model = "Choose a model.";
  }
  return Object.fromEntries(Object.entries(errors).filter(([, message]) => message)) as DraftErrors;
}

export type DraftResult =
  | { ok: true; line: WorkloadLine }
  | { ok: false; errors: DraftErrors };

export function draftToLine(draft: LineDraft): DraftResult {
  const errors = validateDraft(draft);
  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const parsed = workloadLineSchema.safeParse({
    provider: draft.provider,
    model: draft.model,
    requestsPerMonth: toNumber(draft.requestsPerMonth),
    avgInputTokens: toNumber(draft.avgInputTokens),
    avgOutputTokens: toNumber(draft.avgOutputTokens),
    taskType: draft.taskType,
    qualityRequirement: draft.qualityRequirement,
    repeatedPrefixShare: toNumber(draft.repeatedPrefixPercent) / 100,
    batchableShare: toNumber(draft.batchablePercent) / 100,
  });
  // validateDraft checks the same rules, so this is a last guard rather than a user-facing path.
  return parsed.success ? { ok: true, line: parsed.data } : { ok: false, errors: { model: "Check this line." } };
}

export function emptyDraft(): LineDraft {
  return {
    provider: "openai",
    model: "gpt-6.2-sol",
    requestsPerMonth: "",
    avgInputTokens: "",
    avgOutputTokens: "",
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPercent: "0",
    batchablePercent: "0",
  };
}

export interface Preset {
  id: string;
  label: string;
  description: string;
  lines: LineDraft[];
}

/** Illustrative example workloads so visitors can see results before typing their own numbers. */
export const PRESETS: readonly Preset[] = [
  {
    id: "support-bot",
    label: "SaaS support bot",
    description: "150K chats a month on a flagship model, with a long shared system prompt.",
    lines: [{
      provider: "openai", model: "gpt-6.3-astra", requestsPerMonth: "150000",
      avgInputTokens: "2500", avgOutputTokens: "350", taskType: "chat",
      qualityRequirement: "good_enough", repeatedPrefixPercent: "60", batchablePercent: "0",
    }],
  },
  {
    id: "coding-agent",
    label: "Coding agent",
    description: "40K long agent runs a month that must stay on a frontier model.",
    lines: [{
      provider: "anthropic", model: "claude-opus-5-5", requestsPerMonth: "40000",
      avgInputTokens: "12000", avgOutputTokens: "1500", taskType: "agentic_multi_step",
      qualityRequirement: "must_stay_frontier", repeatedPrefixPercent: "70", batchablePercent: "0",
    }],
  },
  {
    id: "ticket-tagger",
    label: "Nightly ticket tagger",
    description: "300K tickets tagged overnight, where speed doesn't matter.",
    lines: [{
      provider: "anthropic", model: "claude-sonnet-5-5", requestsPerMonth: "300000",
      avgInputTokens: "800", avgOutputTokens: "30", taskType: "classification_extraction",
      qualityRequirement: "cheapest_that_works", repeatedPrefixPercent: "50", batchablePercent: "100",
    }],
  },
];

const STORAGE_KEY = "modeldiet:workload:v1";

function isDraft(value: unknown): value is LineDraft {
  if (typeof value !== "object" || value === null) return false;
  const keys: DraftField[] = [
    "provider", "model", "requestsPerMonth", "avgInputTokens", "avgOutputTokens",
    "taskType", "qualityRequirement", "repeatedPrefixPercent", "batchablePercent",
  ];
  return keys.every((key) => typeof (value as Record<string, unknown>)[key] === "string");
}

/** Browser storage can be missing, full or blocked; every failure falls back quietly. */
export function loadDrafts(storage: Pick<Storage, "getItem"> | undefined): LineDraft[] | null {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0 || parsed.length > MAX_LINES) return null;
    return parsed.every(isDraft) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveDrafts(storage: Pick<Storage, "setItem"> | undefined, drafts: LineDraft[]): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(drafts));
  } catch {
    // Saving is a convenience; the form still works without it.
  }
}
