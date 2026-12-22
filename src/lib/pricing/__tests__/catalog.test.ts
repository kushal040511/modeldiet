import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CATALOG, getModel, getModelsForTaskAndQuality, type CatalogModel } from "@/lib/pricing/catalog";
import { TASK_TYPES } from "@/lib/workload/schema";

const readDoc = (name: string) => readFileSync(join(process.cwd(), name), "utf8");

/** Reads "- Name: input $X / output $Y" lines and the "Prompt caching" line after each. */
function parsePricingDoc() {
  const prices = new Map<string, { input: number; output: number; write?: number; read?: number; note?: string }>();
  let last: string | undefined;
  for (const line of readDoc("PRICING_SOURCES.md").split("\n")) {
    const model = line.match(/^- (.+?): input \$([\d.]+) \/ output \$([\d.]+) per 1M tokens/);
    if (model) {
      last = model[1];
      prices.set(last, { input: Number(model[2]), output: Number(model[3]) });
      continue;
    }
    const cache = line.match(/^- Prompt caching: write \$([\d.]+) \/ read \$([\d.]+) per 1M tokens.*\((.*)\)$/);
    if (cache && last) {
      Object.assign(prices.get(last)!, { write: Number(cache[1]), read: Number(cache[2]), note: cache[3] });
    }
  }
  return prices;
}

/** Reads the first table in MODEL_TIERS.md, dropping the † judgment-call marks. */
function parseTierDoc() {
  const doc = readDoc("MODEL_TIERS.md");
  const table = doc.slice(doc.indexOf("## Tiers"), doc.indexOf("## How each task is scored"));
  const rows = new Map<string, (string | null)[]>();
  for (const line of table.split("\n").filter((l) => l.startsWith("| ") && !l.startsWith("| Model") && !l.startsWith("| ---"))) {
    const [name, ...cells] = line.split("|").slice(1, -1).map((cell) => cell.trim());
    rows.set(name, cells.map((cell) => (cell === "–" ? null : cell.replace("†", ""))));
  }
  return rows;
}

const priceDocName = (model: CatalogModel) =>
  model.id === "claude-haiku-5-5"
    ? `${model.displayName}, prompts up to 100,000 tokens`
    : model.provider === "deepseek"
      ? `${model.displayName}, peak`
      : model.displayName;

const tierDocName = (model: CatalogModel) =>
  model.provider === "groq" ? `${model.displayName} (Groq)` : model.displayName;

describe("catalog matches PRICING_SOURCES.md", () => {
  const prices = parsePricingDoc();

  it.each(CATALOG.map((m) => [m.displayName, m] as const))("%s", (_name, model) => {
    const doc = prices.get(priceDocName(model));

    expect(doc).toBeDefined();
    expect(model.rates).toEqual({ inputPer1M: doc!.input, outputPer1M: doc!.output });
    if (model.cache) {
      expect([model.cache.writePer1M, model.cache.readPer1M]).toEqual([doc!.write, doc!.read]);
    } else {
      expect(doc!.write).toBeUndefined();
    }
    const change = model.cache?.writePriceChange;
    if (change) {
      const match = doc!.note?.match(/\$([\d.]+) write from (\d{4}-\d{2}-\d{2})/);
      expect([Number(match?.[1]), match?.[2]]).toEqual([change.writePer1M, change.effectiveFrom]);
    }
  });

  it("covers every priced model in the doc, and no others", () => {
    const docNames = [...prices.keys()].filter(
      (name) => !name.includes("over 100,000") && !name.endsWith("off-peak"),
    );
    expect(docNames.sort()).toEqual(CATALOG.map(priceDocName).sort());
  });

  it("matches the doc's long-context and off-peak prices", () => {
    const haiku = getModel("anthropic", "claude-haiku-5-5")!;
    const over = prices.get("Claude Haiku 5.5, prompts over 100,000 tokens")!;
    const m = haiku.longContext!;
    expect(over.input).toBeCloseTo(haiku.rates.inputPer1M * m.inputMultiplier);
    expect(over.output).toBeCloseTo(haiku.rates.outputPer1M * m.outputMultiplier);
    expect(over.read).toBeCloseTo(haiku.cache!.readPer1M * m.cacheMultiplier);

    for (const model of CATALOG.filter((x) => x.offPeak)) {
      const offPeak = prices.get(`${model.displayName}, off-peak`)!;
      expect(offPeak.input).toBeCloseTo(model.rates.inputPer1M * (1 - model.offPeak!.discount));
      expect(offPeak.read).toBeCloseTo(model.cache!.readPer1M * (1 - model.offPeak!.discount));
    }
  });
});

describe("catalog matches MODEL_TIERS.md", () => {
  const rows = parseTierDoc();

  it("has the same models", () => {
    expect([...rows.keys()].sort()).toEqual(CATALOG.map(tierDocName).sort());
  });

  it.each(CATALOG.map((m) => [m.displayName, m] as const))("%s", (_name, model) => {
    expect(TASK_TYPES.map((task) => model.tiers[task])).toEqual(rows.get(tierDocName(model)));
  });
});

describe("catalog helpers", () => {
  it("finds a model by provider and id", () => {
    expect(getModel("openai", "gpt-6-luna")?.displayName).toBe("GPT-6 Luna");
    expect(getModel("anthropic", "gpt-6-luna")).toBeUndefined();
  });

  it("keeps ids unique within each provider", () => {
    const keys = CATALOG.map((m) => `${m.provider}/${m.id}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("returns only tier A models when the line must stay frontier", () => {
    const frontier = getModelsForTaskAndQuality("chat", "must_stay_frontier");
    expect(frontier.every((m) => m.tiers.chat === "A")).toBe(true);
    expect(frontier.map((m) => m.id)).toContain("gemini-4-hydrogen");
  });

  it("never returns a model with no score or a tier D score", () => {
    const anything = getModelsForTaskAndQuality("rag_qa", "cheapest_that_works");
    expect(anything.map((m) => m.id)).not.toContain("ministral-3-3b");
    expect(anything.every((m) => m.tiers.rag_qa !== "D")).toBe(true);
  });
});
