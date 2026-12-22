import type { QualityRequirement, TaskType } from "@/lib/workload/schema";

/**
 * Every model the cost engine can price or recommend.
 *
 * Prices come from PRICING_SOURCES.md and tiers from MODEL_TIERS.md, both read on
 * 2026-12-21. A test compares this file with those docs, so change both together.
 * All prices are US dollars per 1M tokens.
 */

export const PROVIDERS = ["openai", "anthropic", "google", "mistral", "deepseek", "groq"] as const;
export type Provider = (typeof PROVIDERS)[number];

export const PROVIDER_LABELS: Record<Provider, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  groq: "Groq",
};

/** How capable a model is for one task. See MODEL_TIERS.md. */
export type QualityTier = "A" | "B" | "C" | "D";

/** Where a model sits in its own provider's lineup. Not a quality measure. */
export type SizeClass = "flagship" | "mid" | "small";

export interface TokenRates {
  inputPer1M: number;
  outputPer1M: number;
}

export interface CachePricing {
  /** Price of a cached prefix token on a cache miss. Equals the input price where writing is free. */
  writePer1M: number;
  readPer1M: number;
  /** True when the provider caches without any code change, so current bills already include it. */
  automatic: boolean;
  /** How long a cached prefix lives. null means the provider doesn't publish it. */
  ttlMinutes: number | null;
  /** A scheduled change to the write price. */
  writePriceChange?: { effectiveFrom: string; writePer1M: number };
}

export interface BatchPricing {
  /** Share taken off batch tokens: 0.5 means half price. */
  discount: number;
  /** False when cached tokens get no extra discount in a batch (Groq bills every batch token at the batch rate). */
  stacksWithCache: boolean;
}

export interface LongContextPricing {
  /** Requests with more input tokens than this pay the higher rates on every token. */
  thresholdTokens: number;
  inputMultiplier: number;
  outputMultiplier: number;
  cacheMultiplier: number;
}

export interface OffPeakPricing {
  /** Discount outside peak hours. The listed prices are the peak prices. */
  discount: number;
  peakHoursPerWeek: number;
}

export interface CatalogModel {
  id: string;
  provider: Provider;
  displayName: string;
  sizeClass: SizeClass;
  contextWindowTokens: number;
  rates: TokenRates;
  cache: CachePricing | null;
  batch: BatchPricing | null;
  longContext: LongContextPricing | null;
  offPeak: OffPeakPricing | null;
  /** null means no current public score, so the model is never recommended for that task. */
  tiers: Record<TaskType, QualityTier | null>;
}

type TierRow = [QualityTier | null, QualityTier | null, QualityTier | null, QualityTier | null, QualityTier | null, QualityTier | null];

/** Columns in MODEL_TIERS.md order: chat, classification, summarisation, code, RAG, agentic. */
function tiers(row: TierRow): Record<TaskType, QualityTier | null> {
  const [chat, classification_extraction, summarisation, code_generation, rag_qa, agentic_multi_step] = row;
  return { chat, classification_extraction, summarisation, code_generation, rag_qa, agentic_multi_step };
}

const HALF_PRICE_BATCH: BatchPricing = { discount: 0.5, stacksWithCache: true };
const OPENAI_LONG_CONTEXT: LongContextPricing = {
  thresholdTokens: 272_000,
  inputMultiplier: 2,
  outputMultiplier: 1.5,
  cacheMultiplier: 2,
};
const GEMINI_4_WRITE_FEE_FROM = "2027-01-12";

// Context windows come from the Artificial Analysis leaderboard and the Groq models page.
const ONE_MILLION = 1_000_000;
const GROQ_CONTEXT = 131_072;

export const CATALOG: readonly CatalogModel[] = [
  // OpenAI. Cache writes use the 30-minute option.
  {
    id: "gpt-6.3-astra", provider: "openai", displayName: "GPT-6.3 Astra", sizeClass: "flagship",
    contextWindowTokens: ONE_MILLION, rates: { inputPer1M: 8, outputPer1M: 40 },
    cache: { writePer1M: 10, readPer1M: 0.4, automatic: false, ttlMinutes: 30 },
    batch: HALF_PRICE_BATCH, longContext: OPENAI_LONG_CONTEXT, offPeak: null,
    tiers: tiers(["A", "A", "A", "A", "A", "A"]),
  },
  {
    id: "gpt-6.2-sol", provider: "openai", displayName: "GPT-6.2 Sol", sizeClass: "mid",
    contextWindowTokens: ONE_MILLION, rates: { inputPer1M: 2, outputPer1M: 10 },
    cache: { writePer1M: 2.5, readPer1M: 0.1, automatic: false, ttlMinutes: 30 },
    batch: HALF_PRICE_BATCH, longContext: OPENAI_LONG_CONTEXT, offPeak: null,
    tiers: tiers(["B", "B", "B", "A", "A", "B"]),
  },
  {
    id: "gpt-6.1-terra", provider: "openai", displayName: "GPT-6.1 Terra", sizeClass: "mid",
    contextWindowTokens: ONE_MILLION, rates: { inputPer1M: 1, outputPer1M: 5 },
    cache: { writePer1M: 1.25, readPer1M: 0.05, automatic: false, ttlMinutes: 30 },
    batch: HALF_PRICE_BATCH, longContext: OPENAI_LONG_CONTEXT, offPeak: null,
    tiers: tiers(["B", "B", "A", "B", "B", "B"]),
  },
  {
    id: "gpt-6-luna", provider: "openai", displayName: "GPT-6 Luna", sizeClass: "small",
    contextWindowTokens: ONE_MILLION, rates: { inputPer1M: 0.1, outputPer1M: 0.5 },
    cache: { writePer1M: 0.125, readPer1M: 0.01, automatic: false, ttlMinutes: 30 },
    batch: HALF_PRICE_BATCH, longContext: OPENAI_LONG_CONTEXT, offPeak: null,
    tiers: tiers(["C", "C", "B", "C", "C", "D"]),
  },

  // Anthropic. Cache writes use the 5-minute option.
  {
    id: "claude-fable-5-2", provider: "anthropic", displayName: "Claude Fable 5.2", sizeClass: "flagship",
    contextWindowTokens: ONE_MILLION, rates: { inputPer1M: 8, outputPer1M: 40 },
    cache: { writePer1M: 10, readPer1M: 0.2, automatic: false, ttlMinutes: 5 },
    batch: HALF_PRICE_BATCH, longContext: null, offPeak: null,
    tiers: tiers(["A", "A", "A", "A", "A", "A"]),
  },
  {
    id: "claude-opus-5-5", provider: "anthropic", displayName: "Claude Opus 5.5", sizeClass: "flagship",
    contextWindowTokens: ONE_MILLION, rates: { inputPer1M: 4, outputPer1M: 20 },
    cache: { writePer1M: 5, readPer1M: 0.2, automatic: false, ttlMinutes: 5 },
    batch: HALF_PRICE_BATCH, longContext: null, offPeak: null,
    tiers: tiers(["A", "A", "A", "A", "A", "B"]),
  },
  {
    id: "claude-sonnet-5-5", provider: "anthropic", displayName: "Claude Sonnet 5.5", sizeClass: "mid",
    contextWindowTokens: ONE_MILLION, rates: { inputPer1M: 2, outputPer1M: 10 },
    cache: { writePer1M: 2.5, readPer1M: 0.1, automatic: false, ttlMinutes: 5 },
    batch: HALF_PRICE_BATCH, longContext: null, offPeak: null,
    tiers: tiers(["B", "B", "A", "B", "B", "B"]),
  },
  {
    id: "claude-haiku-5-5", provider: "anthropic", displayName: "Claude Haiku 5.5", sizeClass: "small",
    contextWindowTokens: ONE_MILLION, rates: { inputPer1M: 0.1, outputPer1M: 0.5 },
    cache: { writePer1M: 0.125, readPer1M: 0.01, automatic: false, ttlMinutes: 5 },
    batch: HALF_PRICE_BATCH,
    longContext: { thresholdTokens: 100_000, inputMultiplier: 5, outputMultiplier: 5, cacheMultiplier: 5 },
    offPeak: null,
    tiers: tiers(["C", "C", "B", "C", "C", "C"]),
  },

  // Google. Gemini 4 caching is implicit only, so current bills already include it.
  {
    id: "gemini-4-carbon", provider: "google", displayName: "Gemini 4 Carbon", sizeClass: "flagship",
    contextWindowTokens: ONE_MILLION, rates: { inputPer1M: 4, outputPer1M: 20 },
    cache: {
      writePer1M: 4, readPer1M: 0.2, automatic: true, ttlMinutes: 5,
      writePriceChange: { effectiveFrom: GEMINI_4_WRITE_FEE_FROM, writePer1M: 5 },
    },
    batch: HALF_PRICE_BATCH, longContext: null, offPeak: null,
    tiers: tiers(["A", "A", "A", "B", "A", "A"]),
  },
  {
    id: "gemini-4-neon", provider: "google", displayName: "Gemini 4 Neon", sizeClass: "flagship",
    contextWindowTokens: ONE_MILLION, rates: { inputPer1M: 3, outputPer1M: 15 },
    cache: {
      writePer1M: 3, readPer1M: 0.15, automatic: true, ttlMinutes: 5,
      writePriceChange: { effectiveFrom: GEMINI_4_WRITE_FEE_FROM, writePer1M: 3.75 },
    },
    batch: HALF_PRICE_BATCH, longContext: null, offPeak: null,
    tiers: tiers(["A", "A", "A", "A", "A", "A"]),
  },
  {
    id: "gemini-4-hydrogen", provider: "google", displayName: "Gemini 4 Hydrogen", sizeClass: "mid",
    contextWindowTokens: ONE_MILLION, rates: { inputPer1M: 1.5, outputPer1M: 7.5 },
    cache: {
      writePer1M: 1.5, readPer1M: 0.075, automatic: true, ttlMinutes: 5,
      writePriceChange: { effectiveFrom: GEMINI_4_WRITE_FEE_FROM, writePer1M: 1.875 },
    },
    batch: HALF_PRICE_BATCH, longContext: null, offPeak: null,
    tiers: tiers(["A", "A", "A", "B", "A", "A"]),
  },
  {
    // Explicit caches also pay $1.00 per 1M tokens per hour of storage. The engine leaves that out.
    id: "gemini-3.5-flash-lite", provider: "google", displayName: "Gemini 3.5 Flash-Lite", sizeClass: "small",
    contextWindowTokens: ONE_MILLION, rates: { inputPer1M: 0.3, outputPer1M: 2.5 },
    cache: { writePer1M: 0.3, readPer1M: 0.03, automatic: false, ttlMinutes: null },
    batch: HALF_PRICE_BATCH, longContext: null, offPeak: null,
    tiers: tiers(["B", "B", "B", "C", null, null]),
  },

  // Mistral. No write fee; cache hits are not guaranteed.
  {
    id: "mistral-large-4", provider: "mistral", displayName: "Mistral Large 4", sizeClass: "flagship",
    contextWindowTokens: ONE_MILLION, rates: { inputPer1M: 0.7, outputPer1M: 2.1 },
    cache: { writePer1M: 0.7, readPer1M: 0.07, automatic: false, ttlMinutes: null },
    batch: HALF_PRICE_BATCH, longContext: null, offPeak: null,
    tiers: tiers(["C", "C", "C", "D", "C", "C"]),
  },
  {
    id: "mistral-5-flash", provider: "mistral", displayName: "Mistral 5 Flash", sizeClass: "mid",
    contextWindowTokens: ONE_MILLION, rates: { inputPer1M: 0.21, outputPer1M: 0.6 },
    cache: { writePer1M: 0.21, readPer1M: 0.025, automatic: false, ttlMinutes: null },
    batch: HALF_PRICE_BATCH, longContext: null, offPeak: null,
    tiers: tiers(["C", "B", "B", "C", "C", "B"]),
  },
  {
    id: "mistral-5-nano", provider: "mistral", displayName: "Mistral 5 Nano", sizeClass: "small",
    contextWindowTokens: ONE_MILLION, rates: { inputPer1M: 0.105, outputPer1M: 0.3 },
    cache: { writePer1M: 0.105, readPer1M: 0.0125, automatic: false, ttlMinutes: null },
    batch: HALF_PRICE_BATCH, longContext: null, offPeak: null,
    tiers: tiers(["C", "C", "C", "C", null, null]),
  },
  {
    id: "ministral-3-3b", provider: "mistral", displayName: "Ministral 3 3B", sizeClass: "small",
    contextWindowTokens: 256_000, rates: { inputPer1M: 0.1, outputPer1M: 0.1 },
    cache: null,
    batch: HALF_PRICE_BATCH, longContext: null, offPeak: null,
    tiers: tiers([null, null, null, null, null, null]),
  },

  // DeepSeek. Listed prices are peak; off-peak is half. No batch API.
  {
    id: "deepseek-v4-pro", provider: "deepseek", displayName: "DeepSeek V4 Pro", sizeClass: "flagship",
    contextWindowTokens: ONE_MILLION, rates: { inputPer1M: 1.32, outputPer1M: 3.96 },
    cache: { writePer1M: 1.32, readPer1M: 0.044, automatic: false, ttlMinutes: null },
    batch: null, longContext: null, offPeak: { discount: 0.5, peakHoursPerWeek: 35 },
    tiers: tiers(["B", "B", "B", "C", null, null]),
  },
  {
    id: "deepseek-flash", provider: "deepseek", displayName: "DeepSeek V4.1 Flash", sizeClass: "small",
    contextWindowTokens: ONE_MILLION, rates: { inputPer1M: 0.3, outputPer1M: 1.2 },
    cache: { writePer1M: 0.3, readPer1M: 0.006, automatic: false, ttlMinutes: null },
    batch: null, longContext: null, offPeak: { discount: 0.5, peakHoursPerWeek: 35 },
    tiers: tiers(["C", "C", "C", "C", "C", "B"]),
  },

  // Groq. Caching is automatic; the batch discount replaces it rather than stacking.
  {
    id: "openai/gpt-oss-120b", provider: "groq", displayName: "GPT-OSS 120B", sizeClass: "flagship",
    contextWindowTokens: GROQ_CONTEXT, rates: { inputPer1M: 0.33, outputPer1M: 0.71 },
    cache: { writePer1M: 0.33, readPer1M: 0.17, automatic: true, ttlMinutes: null },
    batch: { discount: 0.5, stacksWithCache: false }, longContext: null, offPeak: null,
    tiers: tiers(["D", "D", "D", "D", null, null]),
  },
  {
    id: "qwen/qwen3.8-27b", provider: "groq", displayName: "Qwen 3.8 27B", sizeClass: "mid",
    contextWindowTokens: GROQ_CONTEXT, rates: { inputPer1M: 0.8, outputPer1M: 4 },
    cache: null, batch: null, longContext: null, offPeak: null,
    tiers: tiers(["C", "C", "C", "C", null, null]),
  },
  {
    id: "openai/gpt-oss-20b", provider: "groq", displayName: "GPT-OSS 20B", sizeClass: "small",
    contextWindowTokens: GROQ_CONTEXT, rates: { inputPer1M: 0.17, outputPer1M: 0.36 },
    cache: { writePer1M: 0.17, readPer1M: 0.09, automatic: true, ttlMinutes: null },
    batch: { discount: 0.5, stacksWithCache: false }, longContext: null, offPeak: null,
    tiers: tiers(["D", "D", "D", "D", null, null]),
  },
];

const ALLOWED_TIERS: Record<QualityRequirement, readonly QualityTier[]> = {
  must_stay_frontier: ["A"],
  good_enough: ["A", "B"],
  cheapest_that_works: ["A", "B", "C"],
};

export function meetsRequirement(tier: QualityTier | null, requirement: QualityRequirement): boolean {
  return tier !== null && ALLOWED_TIERS[requirement].includes(tier);
}

export function getModel(provider: string, modelId: string): CatalogModel | undefined {
  return CATALOG.find((model) => model.provider === provider && model.id === modelId);
}

export function getModelsForTaskAndQuality(
  taskType: TaskType,
  requirement: QualityRequirement,
): CatalogModel[] {
  return CATALOG.filter((model) => meetsRequirement(model.tiers[taskType], requirement));
}
