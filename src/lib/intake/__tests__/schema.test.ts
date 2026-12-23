import { describe, expect, it } from "vitest";
import { parseIntakeOutput, toDrafts, type IntakeLine } from "@/lib/intake/schema";
import { draftToLine } from "@/lib/workload/draft";

const goodLine: IntakeLine = {
  provider: "openai",
  model: "gpt-6.3-astra",
  requestsPerMonth: 40_000,
  avgInputTokens: 2_500,
  avgOutputTokens: 300,
  taskType: "chat",
  qualityRequirement: "good_enough",
  repeatedPrefixShare: 0.8,
  batchableShare: 0,
  inferred: ["avgOutputTokens"],
};

describe("parseIntakeOutput", () => {
  it("accepts output that matches the schema", () => {
    const result = parseIntakeOutput(JSON.stringify({ lines: [goodLine] }));
    expect(result).toEqual({ ok: true, lines: [goodLine] });
  });

  it("rejects text that isn't JSON", () => {
    expect(parseIntakeOutput("Sure! Here is your workload:")).toEqual({ ok: false, reason: "not_json" });
  });

  it.each([
    ["a share above 1", { repeatedPrefixShare: 1.5 }],
    ["negative tokens", { avgInputTokens: -10 }],
    ["a fractional request count", { requestsPerMonth: 1000.5 }],
    ["an unknown task type", { taskType: "poetry" }],
    ["an unknown provider", { provider: "acme" }],
    ["an extra field", { costUsd: 12 }],
    ["an unknown inferred field name", { inferred: ["price"] }],
  ])("rejects %s", (_name, change) => {
    const result = parseIntakeOutput(JSON.stringify({ lines: [{ ...goodLine, ...change }] }));
    expect(result).toEqual({ ok: false, reason: "schema" });
  });

  it("rejects an empty or oversized list of lines", () => {
    expect(parseIntakeOutput(JSON.stringify({ lines: [] })).ok).toBe(false);
    expect(parseIntakeOutput(JSON.stringify({ lines: Array(11).fill(goodLine) })).ok).toBe(false);
  });
});

describe("toDrafts", () => {
  it("turns output into form drafts that pass validation", () => {
    const [result] = toDrafts([goodLine]);
    expect(result.draft).toMatchObject({ model: "gpt-6.3-astra", requestsPerMonth: "40000", repeatedPrefixPercent: "80" });
    expect(result.inferred).toEqual(["avgOutputTokens"]);
    expect(draftToLine(result.draft).ok).toBe(true);
  });

  it("fills gaps with defaults and marks every one as estimated", () => {
    const [result] = toDrafts([{
      ...goodLine, provider: null, model: null, requestsPerMonth: null, taskType: null, batchableShare: null, inferred: [],
    }]);
    expect(result.inferred).toEqual(expect.arrayContaining(["provider", "model", "requestsPerMonth", "taskType", "batchablePercent"]));
    expect(draftToLine(result.draft).ok).toBe(true);
  });

  it("maps a model name written differently to the catalog id", () => {
    const [result] = toDrafts([{ ...goodLine, provider: "anthropic", model: "Claude Sonnet 5.5" }]);
    expect(result.draft.model).toBe("claude-sonnet-5-5");
    expect(result.inferred).not.toContain("model");
  });

  it("swaps an unknown model for a current one from the same provider and flags it", () => {
    const [result] = toDrafts([{ ...goodLine, provider: "anthropic", model: "claude-3-opus" }]);
    expect(result.draft.provider).toBe("anthropic");
    expect(result.inferred).toContain("model");
    expect(draftToLine(result.draft).ok).toBe(true);
  });

  it("never produces zero requests or zero input tokens", () => {
    const [result] = toDrafts([{ ...goodLine, requestsPerMonth: 0, avgInputTokens: 0 }]);
    expect(draftToLine(result.draft).ok).toBe(true);
  });
});
