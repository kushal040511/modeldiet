import { z } from "zod";
import { CATALOG, PROVIDERS } from "@/lib/pricing/catalog";
import type { DraftField, LineDraft } from "@/lib/workload/draft";
import { QUALITY_REQUIREMENTS, TASK_TYPES } from "@/lib/workload/schema";

/**
 * What the intake model must return. The JSON Schema is sent to Groq in strict mode, which needs
 * every field listed and uses null for "not stated". Ranges aren't in the JSON Schema (strict mode
 * doesn't promise to enforce them), so the Zod schema below checks them in code.
 */

export const INFERABLE_FIELDS = [
  "provider",
  "model",
  "requestsPerMonth",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "qualityRequirement",
  "repeatedPrefixPercent",
  "batchablePercent",
] as const satisfies readonly DraftField[];

const nullableInt = z.number().int().nonnegative().nullable();
const nullableShare = z.number().min(0).max(1).nullable();

export const intakeLineSchema = z
  .object({
    provider: z.enum(PROVIDERS).nullable(),
    model: z.string().max(80).nullable(),
    requestsPerMonth: nullableInt,
    avgInputTokens: nullableInt,
    avgOutputTokens: nullableInt,
    taskType: z.enum(TASK_TYPES).nullable(),
    qualityRequirement: z.enum(QUALITY_REQUIREMENTS).nullable(),
    repeatedPrefixShare: nullableShare,
    batchableShare: nullableShare,
    /** Fields the model estimated rather than read from the text. */
    inferred: z.array(z.enum(INFERABLE_FIELDS)).max(INFERABLE_FIELDS.length),
  })
  .strict();

export const intakeOutputSchema = z
  .object({
    lines: z.array(intakeLineSchema).min(1).max(10),
  })
  .strict();

export type IntakeLine = z.infer<typeof intakeLineSchema>;

const nullable = (type: string, extra: Record<string, unknown> = {}) => ({ type: [type, "null"], ...extra });

/** The same shape as JSON Schema, for Groq's response_format. */
export const INTAKE_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["lines"],
  properties: {
    lines: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "provider", "model", "requestsPerMonth", "avgInputTokens", "avgOutputTokens",
          "taskType", "qualityRequirement", "repeatedPrefixShare", "batchableShare", "inferred",
        ],
        properties: {
          provider: { anyOf: [{ type: "string", enum: [...PROVIDERS] }, { type: "null" }] },
          model: nullable("string"),
          requestsPerMonth: nullable("integer"),
          avgInputTokens: nullable("integer"),
          avgOutputTokens: nullable("integer"),
          taskType: { anyOf: [{ type: "string", enum: [...TASK_TYPES] }, { type: "null" }] },
          qualityRequirement: { anyOf: [{ type: "string", enum: [...QUALITY_REQUIREMENTS] }, { type: "null" }] },
          repeatedPrefixShare: nullable("number"),
          batchableShare: nullable("number"),
          inferred: { type: "array", items: { type: "string", enum: [...INFERABLE_FIELDS] } },
        },
      },
    },
  },
} as const;

export type IntakeParseResult =
  | { ok: true; lines: IntakeLine[] }
  | { ok: false; reason: "not_json" | "schema" };

/** Parses the model's raw text. Never throws: bad output is a normal case with a fallback. */
export function parseIntakeOutput(raw: string): IntakeParseResult {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { ok: false, reason: "not_json" };
  }
  const parsed = intakeOutputSchema.safeParse(json);
  return parsed.success ? { ok: true, lines: parsed.data.lines } : { ok: false, reason: "schema" };
}

/** Defaults for anything the description didn't say. Each one is marked as estimated. */
const DEFAULTS = {
  provider: "openai",
  requestsPerMonth: 10_000,
  avgInputTokens: 1_000,
  avgOutputTokens: 300,
  taskType: "chat",
  qualityRequirement: "good_enough",
  repeatedPrefixShare: 0,
  batchableShare: 0,
} as const;

const normalise = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Matches the model's guess at a model name to the catalog, by id or display name. */
function findModel(provider: string, name: string | null) {
  if (!name) return undefined;
  const wanted = normalise(name);
  return CATALOG.find(
    (m) => (m.provider === provider || !provider) && (normalise(m.id) === wanted || normalise(m.displayName) === wanted),
  ) ?? CATALOG.find((m) => normalise(m.id) === wanted || normalise(m.displayName) === wanted);
}

export interface IntakeDraft {
  draft: LineDraft;
  inferred: DraftField[];
}

/** Turns validated model output into form drafts, filling gaps with marked defaults. */
export function toDrafts(lines: IntakeLine[]): IntakeDraft[] {
  return lines.map((line) => {
    const inferred = new Set<DraftField>(line.inferred);
    const pick = <T,>(value: T | null, fallback: T, field: DraftField): T => {
      if (value === null) inferred.add(field);
      return value ?? fallback;
    };

    let model = findModel(line.provider ?? "", line.model);
    if (!model) {
      inferred.add("model");
      const provider = line.provider ?? DEFAULTS.provider;
      model = CATALOG.find((m) => m.provider === provider && m.sizeClass === "mid") ??
        CATALOG.find((m) => m.provider === provider)!;
    }
    if (line.provider === null || line.provider !== model.provider) inferred.add("provider");

    const requests = pick(line.requestsPerMonth, DEFAULTS.requestsPerMonth, "requestsPerMonth");
    const input = pick(line.avgInputTokens, DEFAULTS.avgInputTokens, "avgInputTokens");
    const percent = (share: number) => String(Math.round(share * 100));

    return {
      draft: {
        provider: model.provider,
        model: model.id,
        requestsPerMonth: String(Math.max(requests, 1)),
        avgInputTokens: String(Math.max(input, 1)),
        avgOutputTokens: String(pick(line.avgOutputTokens, DEFAULTS.avgOutputTokens, "avgOutputTokens")),
        taskType: pick(line.taskType, DEFAULTS.taskType, "taskType"),
        qualityRequirement: pick(line.qualityRequirement, DEFAULTS.qualityRequirement, "qualityRequirement"),
        repeatedPrefixPercent: percent(pick(line.repeatedPrefixShare, DEFAULTS.repeatedPrefixShare, "repeatedPrefixPercent")),
        batchablePercent: percent(pick(line.batchableShare, DEFAULTS.batchableShare, "batchablePercent")),
      },
      inferred: [...inferred],
    };
  });
}
