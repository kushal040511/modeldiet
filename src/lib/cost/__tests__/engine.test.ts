import { describe, expect, it } from "vitest";
import {
  analyzeLine,
  analyzeWorkload,
  leverBreakdown,
  METERLINE_DISCOUNT,
  UnknownModelError,
} from "@/lib/cost/engine";
import { monthlyCost } from "@/lib/cost/levers";
import { CATALOG, getModel } from "@/lib/pricing/catalog";
import {
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  type WorkloadLine,
} from "@/lib/workload/schema";

const TODAY = "2026-12-22";

const line = (changes: Partial<WorkloadLine> = {}): WorkloadLine => ({
  provider: "openai",
  model: "gpt-6.3-astra",
  requestsPerMonth: 200_000,
  avgInputTokens: 3_000,
  avgOutputTokens: 400,
  taskType: "chat",
  qualityRequirement: "good_enough",
  repeatedPrefixShare: 0.6,
  batchableShare: 0.3,
  ...changes,
});

const model = (provider: string, id: string) => {
  const found = getModel(provider, id);
  if (!found) throw new Error(`missing ${provider}/${id}`);
  return found;
};

const stepSavings = (result: ReturnType<typeof analyzeLine>) =>
  result.steps.reduce((total, step) => total + step.monthlySavings, 0);

describe("waterfall arithmetic", () => {
  it("never double-counts: the steps add up to the total saving", () => {
    for (const task of TASK_TYPES) {
      for (const requirement of QUALITY_REQUIREMENTS) {
        const result = analyzeLine(line({ taskType: task, qualityRequirement: requirement }), TODAY);
        // Each step is rounded to cents, so allow a cent of rounding per step.
        expect(Math.abs(stepSavings(result) - result.monthlySavings)).toBeLessThanOrEqual(0.03);
      }
    }
  });

  it("prices caching on the new model's rates, not the old model's", () => {
    const work = line({
      provider: "anthropic",
      model: "claude-fable-5-2",
      taskType: "code_generation",
      qualityRequirement: "must_stay_frontier",
      batchableShare: 0,
    });
    const result = analyzeLine(work, TODAY);
    const target = model(result.recommendedModel.provider, result.recommendedModel.model);
    const options = { batchShare: 0, asOf: TODAY };
    const onTarget =
      monthlyCost(target, work, work.requestsPerMonth, { ...options, useCache: false }) -
      monthlyCost(target, work, work.requestsPerMonth, { ...options, useCache: true });
    const fable = model("anthropic", "claude-fable-5-2");
    const onOldModel =
      monthlyCost(fable, work, work.requestsPerMonth, { ...options, useCache: false }) -
      monthlyCost(fable, work, work.requestsPerMonth, { ...options, useCache: true });

    expect(result.plan).toBe("switch");
    expect(result.steps[1].monthlySavings).toBeCloseTo(onTarget, 1);
    expect(result.steps[1].monthlySavings).not.toBeCloseTo(onOldModel, 0);
  });

  it("never reports a negative saving or a higher bill", () => {
    for (const current of CATALOG) {
      for (const task of TASK_TYPES) {
        for (const requirement of QUALITY_REQUIREMENTS) {
          const work = line({ provider: current.provider, model: current.id, taskType: task, qualityRequirement: requirement });
          const result = analyzeLine(work, TODAY);
          expect(result.monthlySavings).toBeGreaterThanOrEqual(0);
          expect(result.optimizedMonthly).toBeLessThanOrEqual(result.baselineMonthly);
        }
      }
    }
  });
});

describe("quality requirements", () => {
  it("must_stay_frontier never routes and only switches to a tier A model", () => {
    for (const current of CATALOG) {
      for (const task of TASK_TYPES) {
        const work = line({ provider: current.provider, model: current.id, taskType: task, qualityRequirement: "must_stay_frontier" });
        const result = analyzeLine(work, TODAY);
        expect(result.plan).not.toBe("route");
        expect(result.routedModel).toBeNull();
        if (result.plan === "switch") expect(result.recommendedModel.tier).toBe("A");
      }
    }
  });

  it("still offers a cheaper frontier model when one exists", () => {
    const result = analyzeLine(line({ qualityRequirement: "must_stay_frontier", batchableShare: 0 }), TODAY);
    expect(result.plan).toBe("switch");
    expect(result.recommendedModel.tier).toBe("A");
    expect(result.monthlySavings).toBeGreaterThan(0);
  });

  it("never recommends a model whose context window is too small", () => {
    const result = analyzeLine(
      line({ avgInputTokens: 200_000, qualityRequirement: "cheapest_that_works", taskType: "classification_extraction" }),
      TODAY,
    );
    const used = [result.recommendedModel, result.routedModel, ...result.topThreeAlternatives].filter(Boolean);
    expect(used.every((m) => m!.provider !== "groq")).toBe(true);
  });
});

describe("provider pricing rules", () => {
  it("applies OpenAI's 272K cliff to the whole request", () => {
    const at = analyzeLine(line({ avgInputTokens: 272_000, avgOutputTokens: 0, repeatedPrefixShare: 0 }), TODAY);
    const over = analyzeLine(line({ avgInputTokens: 272_001, avgOutputTokens: 0, repeatedPrefixShare: 0 }), TODAY);
    expect(over.baselineMonthly / at.baselineMonthly).toBeCloseTo(2, 3);
  });

  it("applies Claude Haiku 5.5's 100K cliff", () => {
    const haiku = { provider: "anthropic", model: "claude-haiku-5-5", avgOutputTokens: 0, repeatedPrefixShare: 0 };
    const at = analyzeLine(line({ ...haiku, avgInputTokens: 100_000 }), TODAY);
    const over = analyzeLine(line({ ...haiku, avgInputTokens: 100_001 }), TODAY);
    expect(over.baselineMonthly / at.baselineMonthly).toBeCloseTo(5, 3);
  });

  it("does not stack Groq's batch discount with caching", () => {
    const work = line({ repeatedPrefixShare: 0.9 });
    const groq = model("groq", "openai/gpt-oss-120b");
    const uncached = monthlyCost(groq, { ...work, repeatedPrefixShare: 0 }, 1000, { useCache: false, batchShare: 1, asOf: TODAY });
    const cached = monthlyCost(groq, work, 1000, { useCache: true, batchShare: 1, asOf: TODAY });
    expect(cached).toBeCloseTo(uncached);
  });

  it.each([
    ["anthropic", "claude-sonnet-5-5"],
    ["mistral", "mistral-5-flash"],
    ["google", "gemini-4-hydrogen"],
    ["openai", "gpt-6.2-sol"],
  ])("stacks batch and caching for %s", (provider, id) => {
    const work = line({ repeatedPrefixShare: 0.9 });
    const m = model(provider, id);
    const options = { useCache: true, asOf: TODAY };
    const sync = monthlyCost(m, work, 100_000, { ...options, batchShare: 0 });
    const batch = monthlyCost(m, work, 100_000, { ...options, batchShare: 1 });
    expect(batch).toBeCloseTo(sync / 2);
  });

  it("moves waiting DeepSeek work off-peak instead of inventing a batch API", () => {
    const work = line({
      provider: "deepseek",
      model: "deepseek-flash",
      taskType: "rag_qa",
      qualityRequirement: "cheapest_that_works",
      requestsPerMonth: 1_000_000,
      avgInputTokens: 20_000,
      avgOutputTokens: 50,
      repeatedPrefixShare: 0.95,
      batchableShare: 0.2,
    });
    const result = analyzeLine(work, TODAY);
    expect(model("deepseek", "deepseek-flash").batch).toBeNull();
    expect(result.plan).toBe("keep");
    expect(result.steps[2]).toMatchObject({ label: "Off-peak hours", applied: true });
    expect(result.steps[2].monthlySavings).toBeGreaterThan(0);
  });

  it("adds Gemini 4's cache write fee from 12 January 2027", () => {
    const work = line({ provider: "google", model: "gemini-4-carbon", qualityRequirement: "must_stay_frontier", requestsPerMonth: 1_000 });
    const before = analyzeLine(work, "2027-01-11");
    const after = analyzeLine(work, "2027-01-12");
    expect(after.baselineMonthly).toBeGreaterThan(before.baselineMonthly);
  });
});

describe("report", () => {
  it("is honest about an already efficient workload", () => {
    const report = analyzeWorkload(
      [line({ model: "gpt-6-luna", taskType: "summarisation", qualityRequirement: "good_enough", requestsPerMonth: 5_000, repeatedPrefixShare: 0, batchableShare: 0 })],
      TODAY,
    );
    expect(report.monthlySavings).toBeLessThan(50);
    expect(report.monthlySavings).toBeGreaterThanOrEqual(0);
    expect(report.isMinimalSavings).toBe(true);
    expect(report.isHighSavings).toBe(false);
  });

  it("flags high savings above $1,000 a month", () => {
    const report = analyzeWorkload([line({ requestsPerMonth: 1_000_000 })], TODAY);
    expect(report.monthlySavings).toBeGreaterThan(1000);
    expect(report.isHighSavings).toBe(true);
  });

  it("keeps Meterline's discount out of the savings and flags", () => {
    const report = analyzeWorkload([line({ model: "gpt-6-luna", requestsPerMonth: 5_000, repeatedPrefixShare: 0, batchableShare: 0 })], TODAY);
    expect(report.meterline.monthlyCost).toBeCloseTo(report.optimizedMonthly * (1 - METERLINE_DISCOUNT), 1);
    expect(report.monthlySavings).toBeCloseTo(report.baselineMonthly - report.optimizedMonthly, 2);
  });

  it("totals several lines as the exact sum of each line", () => {
    const lines = [
      line(),
      line({ provider: "anthropic", model: "claude-opus-5-5", taskType: "agentic_multi_step" }),
      line({ provider: "groq", model: "openai/gpt-oss-20b", taskType: "classification_extraction", requestsPerMonth: 5_000 }),
    ];
    const report = analyzeWorkload(lines, TODAY);
    const sum = (pick: (r: (typeof report.lines)[number]) => number) =>
      Math.round(report.lines.reduce((t, r) => t + pick(r), 0) * 100) / 100;

    expect(report.baselineMonthly).toBe(sum((r) => r.baselineMonthly));
    expect(report.optimizedMonthly).toBe(sum((r) => r.optimizedMonthly));
    expect(report.monthlySavings).toBe(sum((r) => r.monthlySavings));
  });

  it("returns the same answer every time for the same input", () => {
    expect(analyzeWorkload([line()], TODAY)).toEqual(analyzeWorkload([line()], TODAY));
  });

  it("gives a reason and up to three alternatives that differ from the recommendation", () => {
    const result = analyzeLine(line(), TODAY);
    expect(result.oneSentenceReason.length).toBeGreaterThan(20);
    expect(result.topThreeAlternatives).toHaveLength(3);
    for (const alt of result.topThreeAlternatives) {
      expect(alt.model).not.toBe(result.recommendedModel.model);
      expect(alt.monthlyCost).toBeGreaterThanOrEqual(result.optimizedMonthly);
    }
  });

  it("rejects a model that isn't in the catalog", () => {
    expect(() => analyzeLine(line({ model: "gpt-unknown" }), TODAY)).toThrow(UnknownModelError);
  });
});

describe("leverBreakdown", () => {
  it("splits savings by lever and adds up to the total", () => {
    const report = analyzeWorkload(
      [line(), line({ provider: "anthropic", model: "claude-fable-5-2", taskType: "code_generation", qualityRequirement: "must_stay_frontier" })],
      TODAY,
    );
    const levers = leverBreakdown(report);
    const sum = Object.values(levers).reduce((a, b) => a + b, 0);

    expect(Math.abs(sum - report.monthlySavings)).toBeLessThanOrEqual(0.06);
    expect(levers.routing).toBeGreaterThan(0);
    expect(levers.downgrade).toBeGreaterThan(0);
  });
});

describe("routing from a new main model", () => {
  // The SaaS support bot example: a frontier chat model where "good enough" is fine.
  const bot = line({ requestsPerMonth: 150_000, avgInputTokens: 2_500, avgOutputTokens: 350, batchableShare: 0 });

  it("shows the switch and the routing as separate steps when the main model changes", () => {
    const result = analyzeLine(bot, TODAY);
    expect(result.plan).toBe("route");
    expect(result.recommendedModel.model).not.toBe(bot.model);

    const [switchStep, routeStep] = result.steps;
    expect(switchStep).toMatchObject({ key: "model", applied: true });
    expect(routeStep).toMatchObject({ key: "routing", applied: true });
    expect(switchStep.monthlySavings).toBeGreaterThan(0);
    expect(routeStep.monthlySavings).toBeGreaterThan(0);
    // The routing step starts from the cost the switch left, so the two add up to the combined change.
    expect(routeStep.monthlySavings).toBeCloseTo(switchStep.monthlyCostAfter - routeStep.monthlyCostAfter, 2);
    expect(result.oneSentenceReason).toMatch(/^Switching to /);
  });

  it("credits both the downgrade and the routing lever, and still adds up", () => {
    const report = analyzeWorkload([bot], TODAY);
    const levers = leverBreakdown(report);
    expect(levers.downgrade).toBeGreaterThan(0);
    expect(levers.routing).toBeGreaterThan(0);
    const sum = Object.values(levers).reduce((a, b) => a + b, 0);
    expect(Math.abs(sum - report.monthlySavings)).toBeLessThanOrEqual(0.05);
  });
});
