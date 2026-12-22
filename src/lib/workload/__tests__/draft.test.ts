import { describe, expect, it } from "vitest";
import { analyzeWorkload } from "@/lib/cost/engine";
import { draftToLine, loadDrafts, PRESETS, saveDrafts, type LineDraft } from "@/lib/workload/draft";

const draft = (changes: Partial<LineDraft> = {}): LineDraft => ({
  ...PRESETS[0].lines[0],
  ...changes,
});

describe("draftToLine", () => {
  it("turns form text into a workload line, with percentages as shares", () => {
    const result = draftToLine(draft({ requestsPerMonth: "150,000", repeatedPrefixPercent: "60" }));
    expect(result).toMatchObject({ ok: true, line: { requestsPerMonth: 150_000, repeatedPrefixShare: 0.6 } });
  });

  it.each([
    ["requestsPerMonth", "", "Enter requests per month."],
    ["requestsPerMonth", "0", "Must be at least 1."],
    ["avgInputTokens", "12.5", "Use a whole number."],
    ["avgOutputTokens", "-3", "Can't be negative."],
    ["batchablePercent", "120", "Must be between 0 and 100."],
    ["model", "not-a-model", "Choose a model."],
  ] as const)("rejects %s = %j with a clear message", (field, value, message) => {
    const result = draftToLine(draft({ [field]: value }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors[field]).toBe(message);
  });

  it("allows zero output tokens", () => {
    expect(draftToLine(draft({ avgOutputTokens: "0" })).ok).toBe(true);
  });
});

describe("presets", () => {
  it.each(PRESETS.map((p) => [p.label, p] as const))("%s is valid and can be analysed", (_label, preset) => {
    const lines = preset.lines.map((d) => {
      const result = draftToLine(d);
      if (!result.ok) throw new Error(JSON.stringify(result.errors));
      return result.line;
    });
    expect(analyzeWorkload(lines, "2026-12-22").baselineMonthly).toBeGreaterThan(0);
  });
});

describe("saved drafts", () => {
  const memory = () => {
    const store = new Map<string, string>();
    return { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
  };

  it("saves and restores the form", () => {
    const storage = memory();
    saveDrafts(storage, [draft()]);
    expect(loadDrafts(storage)).toEqual([draft()]);
  });

  it("ignores missing, broken or tampered data", () => {
    const storage = memory();
    expect(loadDrafts(undefined)).toBeNull();
    expect(loadDrafts(storage)).toBeNull();
    storage.setItem("modeldiet:workload:v1", "{not json");
    expect(loadDrafts(storage)).toBeNull();
    storage.setItem("modeldiet:workload:v1", JSON.stringify([{ provider: 1 }]));
    expect(loadDrafts(storage)).toBeNull();
  });

  it("survives storage that throws", () => {
    const broken = {
      getItem: () => { throw new Error("blocked"); },
      setItem: () => { throw new Error("full"); },
    };
    expect(loadDrafts(broken)).toBeNull();
    expect(() => saveDrafts(broken, [draft()])).not.toThrow();
  });
});
