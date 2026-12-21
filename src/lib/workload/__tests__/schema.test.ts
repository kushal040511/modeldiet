import { describe, expect, it } from "vitest";
import { workloadLineSchema, type WorkloadLine } from "@/lib/workload/schema";

const validLine: WorkloadLine = {
  provider: "example-provider",
  model: "example-model",
  requestsPerMonth: 40_000,
  avgInputTokens: 3_000,
  avgOutputTokens: 400,
  taskType: "chat",
  qualityRequirement: "good_enough",
  repeatedPrefixShare: 0.6,
  batchableShare: 0,
};

const accepts = (changes: Record<string, unknown>) =>
  workloadLineSchema.safeParse({ ...validLine, ...changes }).success;

describe("workloadLineSchema", () => {
  it("accepts a complete line unchanged", () => {
    expect(workloadLineSchema.parse(validLine)).toEqual(validLine);
  });

  it("accepts shares at both ends of the range", () => {
    expect(accepts({ repeatedPrefixShare: 0, batchableShare: 1 })).toBe(true);
  });

  it.each([
    ["a share above 1", { repeatedPrefixShare: 1.2 }],
    ["a share below 0", { batchableShare: -0.1 }],
    ["negative input tokens", { avgInputTokens: -1 }],
    ["negative output tokens", { avgOutputTokens: -1 }],
    ["zero requests", { requestsPerMonth: 0 }],
    ["an unknown task type", { taskType: "poetry" }],
    ["a blank model", { model: "  " }],
    ["a number sent as text", { requestsPerMonth: "40000" }],
  ])("rejects %s", (_name, changes) => {
    expect(accepts(changes)).toBe(false);
  });
});
