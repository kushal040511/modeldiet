import { MAX_INTAKE_CHARS } from "@/lib/constants";
import { callGroq, IntakeCallError, MAX_COMPLETION_TOKENS, type FetchLike } from "@/lib/intake/groq";
import { INTAKE_SYSTEM_PROMPT } from "@/lib/intake/prompt";
import { parseIntakeOutput, toDrafts, type IntakeDraft } from "@/lib/intake/schema";
import { getModel } from "@/lib/pricing/catalog";

/** Limits per visitor. Generous for real use, tight enough to stop scripted abuse. */
export const INTAKE_LIMITS = { perMinute: 5, perDay: 30 } as const;

export type IntakeFailure = "disabled" | "too_long" | "empty" | "rate_limited" | "cap_reached" | "failed";

export type IntakeResponse =
  | { ok: true; lines: IntakeDraft[] }
  | { ok: false; reason: IntakeFailure; message: string };

const MESSAGES: Record<IntakeFailure, string> = {
  disabled: "Describing your workload in words isn't available right now. Please fill in the form below.",
  too_long: `Please keep the description under ${MAX_INTAKE_CHARS.toLocaleString("en-US")} characters.`,
  empty: "Describe your workload first, for example which model you use and how many requests a month.",
  rate_limited: "You've used this a lot in a short time. Please wait a minute, or fill in the form below.",
  cap_reached: "This feature has reached its daily limit. Please fill in the form below; it works the same way.",
  failed: "We couldn't read that description. Please fill in the form below instead.",
};

const fail = (reason: IntakeFailure): IntakeResponse => ({ ok: false, reason, message: MESSAGES[reason] });

export interface IntakeDeps {
  enabled: boolean;
  apiKey: string | undefined;
  model: string;
  dailyCapUsd: number;
  visitorKey: string;
  db: {
    hitRateLimit(key: string, windowSeconds: number, max: number): Promise<boolean>;
    reserveLlmSpend(amountUsd: number, capUsd: number): Promise<boolean>;
    releaseLlmSpend(amountUsd: number): Promise<void>;
  } | null;
  fetchImpl?: FetchLike;
  log?: (event: string, detail?: Record<string, unknown>) => void;
}

/** Price of the intake model per token, from the same catalog the cost engine uses. */
function intakePrices(model: string) {
  const entry = getModel("groq", model);
  // Unknown intake models are priced as the most expensive model in the catalog, to stay safe.
  const input = (entry?.rates.inputPer1M ?? 8) / 1_000_000;
  const output = (entry?.rates.outputPer1M ?? 40) / 1_000_000;
  return { input, output };
}

/**
 * Worst-case cost of one call: every character counted as a token (real text averages about
 * four characters per token) and the full output allowance used.
 */
export function worstCaseCostUsd(description: string, model: string): number {
  const prices = intakePrices(model);
  const inputTokens = INTAKE_SYSTEM_PROMPT.length + description.length + 50;
  return inputTokens * prices.input + MAX_COMPLETION_TOKENS * prices.output;
}

/**
 * The whole intake flow. Every check that can stop a call runs before any money is spent, and the
 * spend cap fails closed: with no database to count spend, the AI stays off.
 */
export async function runIntake(rawDescription: string, deps: IntakeDeps): Promise<IntakeResponse> {
  const log = deps.log ?? (() => {});
  const description = rawDescription.trim();

  if (!deps.enabled || !deps.apiKey || !deps.db) return fail("disabled");
  if (description.length === 0) return fail("empty");
  if (description.length > MAX_INTAKE_CHARS) return fail("too_long");

  try {
    const minuteOk = await deps.db.hitRateLimit(`${deps.visitorKey}:m`, 60, INTAKE_LIMITS.perMinute);
    const dayOk = minuteOk && (await deps.db.hitRateLimit(`${deps.visitorKey}:d`, 86_400, INTAKE_LIMITS.perDay));
    if (!dayOk) return fail("rate_limited");
  } catch (error) {
    log("intake.rate_limit_error", { error: String(error) });
    return fail("disabled");
  }

  const reserved = worstCaseCostUsd(description, deps.model);
  try {
    if (!(await deps.db.reserveLlmSpend(reserved, deps.dailyCapUsd))) {
      log("intake.cap_reached", { capUsd: deps.dailyCapUsd });
      return fail("cap_reached");
    }
  } catch (error) {
    log("intake.spend_error", { error: String(error) });
    return fail("disabled");
  }

  let actual = reserved;
  try {
    const result = await callGroq(description, { apiKey: deps.apiKey, model: deps.model, fetchImpl: deps.fetchImpl });
    const prices = intakePrices(deps.model);
    actual = Math.min(reserved, result.inputTokens * prices.input + result.outputTokens * prices.output);

    const parsed = parseIntakeOutput(result.content);
    if (!parsed.ok) {
      log("intake.invalid_output", { reason: parsed.reason });
      return fail("failed");
    }
    return { ok: true, lines: toDrafts(parsed.lines) };
  } catch (error) {
    log("intake.call_failed", { kind: error instanceof IntakeCallError ? error.kind : "unknown" });
    return fail("failed");
  } finally {
    // Hand back the part of the reservation the call didn't use. If this fails, we over-count, which is safe.
    if (reserved > actual) await deps.db.releaseLlmSpend(reserved - actual).catch(() => {});
  }
}
