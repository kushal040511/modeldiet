import { describe, expect, it } from "vitest";
import {
  anyTimeMultiplier,
  cacheHitRate,
  MINUTES_PER_MONTH,
  monthlyCost,
  perTokenRates,
} from "@/lib/cost/levers";
import { getModel } from "@/lib/pricing/catalog";
import type { WorkloadLine } from "@/lib/workload/schema";

const model = (provider: string, id: string) => {
  const found = getModel(provider, id);
  if (!found) throw new Error(`missing ${provider}/${id}`);
  return found;
};

const line = (changes: Partial<WorkloadLine> = {}): WorkloadLine => ({
  provider: "openai",
  model: "gpt-6.2-sol",
  requestsPerMonth: 100_000,
  avgInputTokens: 1_000,
  avgOutputTokens: 0,
  taskType: "chat",
  qualityRequirement: "good_enough",
  repeatedPrefixShare: 0,
  batchableShare: 0,
  ...changes,
});

const TODAY = "2026-12-22";
const plain = { useCache: false, batchShare: 0, asOf: TODAY };

describe("cacheHitRate", () => {
  it("is about 63% when one request arrives per cache lifetime", () => {
    expect(cacheHitRate(MINUTES_PER_MONTH / 5, 5)).toBeCloseTo(1 - Math.exp(-1));
  });

  it("is 0 with no traffic and near 1 with heavy traffic", () => {
    expect(cacheHitRate(0, 5)).toBe(0);
    expect(cacheHitRate(10_000_000, 5)).toBeGreaterThan(0.999);
  });
});

describe("perTokenRates", () => {
  it("applies OpenAI's 272K cliff to the whole request", () => {
    const sol = model("openai", "gpt-6.2-sol");
    const under = perTokenRates(sol, 272_000, TODAY);
    const over = perTokenRates(sol, 272_001, TODAY);
    expect(over.input / under.input).toBeCloseTo(2);
    expect(over.output / under.output).toBeCloseTo(1.5);
    expect(over.cacheRead! / under.cacheRead!).toBeCloseTo(2);
  });

  it("raises Gemini 4 cache writes to 1.25x input from 12 January 2027", () => {
    const hydrogen = model("google", "gemini-4-hydrogen");
    expect(perTokenRates(hydrogen, 1000, "2027-01-11").cacheWrite! * 1e6).toBeCloseTo(1.5);
    expect(perTokenRates(hydrogen, 1000, "2027-01-12").cacheWrite! * 1e6).toBeCloseTo(1.875);
  });
});

describe("monthlyCost", () => {
  it("prices plain input and output tokens", () => {
    // 100,000 requests × (1,000 × $2 + 500 × $10) per 1M tokens
    const cost = monthlyCost(model("openai", "gpt-6.2-sol"), line({ avgOutputTokens: 500 }), 100_000, plain);
    expect(cost).toBeCloseTo(700);
  });

  it("halves batch traffic when the provider has a batch discount", () => {
    const sol = model("openai", "gpt-6.2-sol");
    const full = monthlyCost(sol, line(), 100_000, plain);
    const allBatch = monthlyCost(sol, line(), 100_000, { ...plain, batchShare: 1 });
    expect(allBatch).toBeCloseTo(full / 2);
  });

  it("blends DeepSeek peak and off-peak prices for traffic sent any time", () => {
    const flash = model("deepseek", "deepseek-flash");
    expect(anyTimeMultiplier(flash)).toBeCloseTo(35 / 168 + (133 / 168) * 0.5);
    const anyTime = monthlyCost(flash, line(), 100_000, plain);
    const offPeak = monthlyCost(flash, line(), 100_000, { ...plain, batchShare: 1 });
    expect(offPeak).toBeCloseTo(100_000 * 1000 * 0.15e-6);
    expect(anyTime).toBeGreaterThan(offPeak);
  });

  it("only charges the cache write price on a miss", () => {
    const sonnet = model("anthropic", "claude-sonnet-5-5");
    const work = line({ repeatedPrefixShare: 1 });
    const cached = monthlyCost(sonnet, work, 100_000, { ...plain, useCache: true });
    const hit = cacheHitRate(100_000, 5);
    expect(cached).toBeCloseTo(100_000 * 1000 * (hit * 0.1e-6 + (1 - hit) * 2.5e-6));
  });

  it("ignores the caching switch for models without caching", () => {
    const qwen = model("groq", "qwen/qwen3.8-27b");
    const work = line({ repeatedPrefixShare: 0.9 });
    expect(monthlyCost(qwen, work, 100_000, { ...plain, useCache: true })).toBe(
      monthlyCost(qwen, work, 100_000, plain),
    );
  });
});
