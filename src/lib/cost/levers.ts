import type { CatalogModel } from "@/lib/pricing/catalog";
import type { TaskType, WorkloadLine } from "@/lib/workload/schema";

/**
 * Pure pricing functions the engine combines. No I/O, no clock, no randomness:
 * the same inputs always give the same dollars.
 */

/** Assumption: a 30-day month with traffic spread evenly across it. */
export const MINUTES_PER_MONTH = 30 * 24 * 60;

/** Assumption: when a provider doesn't publish how long a cache lives, use the shortest common lifetime. */
export const DEFAULT_CACHE_TTL_MINUTES = 5;

/**
 * Assumption: the share of requests easy enough for a smaller model when routing.
 * There is no public source for these; they are our estimates and the UI must say so.
 */
export const ROUTING_EASY_SHARE: Record<TaskType, number> = {
  classification_extraction: 0.75,
  chat: 0.5,
  summarisation: 0.5,
  rag_qa: 0.5,
  code_generation: 0.25,
  agentic_multi_step: 0.25,
};

const HOURS_PER_WEEK = 168;

/**
 * Chance that a request finds its prefix still cached. If requests arrive at random at an
 * even rate, the chance the previous one came within the cache lifetime is 1 - e^(-rate × lifetime).
 */
export function cacheHitRate(requestsPerMonth: number, ttlMinutes: number): number {
  if (requestsPerMonth <= 0) return 0;
  const requestsPerMinute = requestsPerMonth / MINUTES_PER_MONTH;
  return 1 - Math.exp(-requestsPerMinute * ttlMinutes);
}

export interface PerTokenRates {
  input: number;
  output: number;
  cacheWrite: number | null;
  cacheRead: number | null;
}

/** Per-token prices for one request of this size, including any long-context cliff and dated price change. */
export function perTokenRates(model: CatalogModel, inputTokens: number, asOf: string): PerTokenRates {
  const long = model.longContext && inputTokens > model.longContext.thresholdTokens ? model.longContext : null;
  const change = model.cache?.writePriceChange;
  const writePer1M = change && asOf >= change.effectiveFrom ? change.writePer1M : model.cache?.writePer1M;
  const perToken = (per1M: number, multiplier = 1) => (per1M * multiplier) / 1_000_000;

  return {
    input: perToken(model.rates.inputPer1M, long?.inputMultiplier),
    output: perToken(model.rates.outputPer1M, long?.outputMultiplier),
    cacheWrite: writePer1M === undefined ? null : perToken(writePer1M, long?.cacheMultiplier),
    cacheRead: model.cache ? perToken(model.cache.readPer1M, long?.cacheMultiplier) : null,
  };
}

/** True when the long-context cliff applies to this request size. */
export function isOverLongContextCliff(model: CatalogModel, inputTokens: number): boolean {
  return model.longContext !== null && inputTokens > model.longContext.thresholdTokens;
}

/**
 * Price multiplier for traffic sent at any time of day. For DeepSeek, peak hours cost the listed
 * price and the rest of the week costs less, so evenly spread traffic pays a blend.
 */
export function anyTimeMultiplier(model: CatalogModel): number {
  if (!model.offPeak) return 1;
  const peakShare = model.offPeak.peakHoursPerWeek / HOURS_PER_WEEK;
  return peakShare + (1 - peakShare) * (1 - model.offPeak.discount);
}

export interface CostOptions {
  /** Turn on prompt caching. Ignored when the model has none; automatic caching is always on. */
  useCache: boolean;
  /** Share of requests sent through batch, or off-peak for DeepSeek. 0 to 1. */
  batchShare: number;
  /** Date the prices are for, as YYYY-MM-DD. */
  asOf: string;
}

export function cachingIsOn(model: CatalogModel, useCache: boolean): boolean {
  return model.cache !== null && (model.cache.automatic || useCache);
}

/** Monthly cost of sending `requests` requests from this workload line to one model. */
export function monthlyCost(
  model: CatalogModel,
  line: WorkloadLine,
  requests: number,
  options: CostOptions,
): number {
  if (requests <= 0) return 0;
  const rates = perTokenRates(model, line.avgInputTokens, options.asOf);
  const caching = cachingIsOn(model, options.useCache) && line.repeatedPrefixShare > 0;
  const outputCost = line.avgOutputTokens * rates.output;

  // Without caching every input token pays the input price.
  const uncachedRequest = line.avgInputTokens * rates.input + outputCost;

  let cachedRequest = uncachedRequest;
  if (caching && rates.cacheRead !== null && rates.cacheWrite !== null) {
    const ttl = model.cache?.ttlMinutes ?? DEFAULT_CACHE_TTL_MINUTES;
    const hit = cacheHitRate(requests, ttl);
    const prefixTokens = line.avgInputTokens * line.repeatedPrefixShare;
    const prefixCost = prefixTokens * (hit * rates.cacheRead + (1 - hit) * rates.cacheWrite);
    cachedRequest = (line.avgInputTokens - prefixTokens) * rates.input + prefixCost + outputCost;
  }

  const timeOfDay = anyTimeMultiplier(model);
  const normalRequest = cachedRequest * timeOfDay;

  let batchRequest = normalRequest;
  if (model.batch) {
    const discounted = model.batch.stacksWithCache ? cachedRequest : uncachedRequest;
    batchRequest = discounted * (1 - model.batch.discount);
  } else if (model.offPeak) {
    batchRequest = cachedRequest * (1 - model.offPeak.discount);
  }

  const batchShare = Math.min(Math.max(options.batchShare, 0), 1);
  return requests * ((1 - batchShare) * normalRequest + batchShare * batchRequest);
}
