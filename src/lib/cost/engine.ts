import { monthlyCost, ROUTING_EASY_SHARE } from "@/lib/cost/levers";
import {
  CATALOG,
  getModel,
  meetsRequirement,
  type CatalogModel,
  type QualityTier,
} from "@/lib/pricing/catalog";
import {
  QUALITY_REQUIREMENT_LABELS,
  TASK_TYPE_LABELS,
  type WorkloadLine,
} from "@/lib/workload/schema";

/**
 * Deterministic cost engine. It finds the cheapest plan for each workload line that keeps the
 * user's quality requirement, then explains it as a waterfall of savings:
 * baseline → model switch or routing → prompt caching → batch or off-peak.
 * Each step starts from the cost left by the one before, so savings are never counted twice.
 * Meterline's committed-use discount is reported separately and is not part of "savings".
 */

/** Assumption from the assignment brief: Meterline sells committed capacity at a flat 20% off. */
export const METERLINE_DISCOUNT = 0.2;
export const HIGH_SAVINGS_MONTHLY = 1000;
export const MINIMAL_SAVINGS_MONTHLY = 50;

export class UnknownModelError extends Error {
  constructor(provider: string, model: string) {
    super(`Unknown model: ${provider}/${model}`);
    this.name = "UnknownModelError";
  }
}

export type StepKey = "model" | "routing" | "caching" | "batch";

export interface WaterfallStep {
  key: StepKey;
  label: string;
  monthlyCostAfter: number;
  monthlySavings: number;
  applied: boolean;
  detail: string;
}

export interface ModelRef {
  provider: string;
  model: string;
  displayName: string;
  tier: QualityTier | null;
}

export interface Alternative extends ModelRef {
  monthlyCost: number;
  tradeOff: string;
}

export interface LineResult {
  line: WorkloadLine;
  baselineMonthly: number;
  optimizedMonthly: number;
  monthlySavings: number;
  annualSavings: number;
  steps: WaterfallStep[];
  plan: "keep" | "switch" | "route";
  recommendedModel: ModelRef;
  /** Only set when routing: the cheaper model that takes the easy requests. */
  routedModel: (ModelRef & { share: number }) | null;
  oneSentenceReason: string;
  topThreeAlternatives: Alternative[];
  withMeterlineMonthly: number;
}

export interface CostReport {
  lines: LineResult[];
  baselineMonthly: number;
  optimizedMonthly: number;
  monthlySavings: number;
  annualSavings: number;
  isHighSavings: boolean;
  isMinimalSavings: boolean;
  meterline: { discount: number; monthlyCost: number; extraMonthlySavings: number };
  assumptions: string[];
}

export const ASSUMPTIONS = [
  "You don't use prompt caching or batch today, except where the provider caches automatically.",
  "Traffic is spread evenly across a 30-day month.",
  "Cache hits are estimated from how often requests arrive compared with how long the cache lasts. Where a provider doesn't publish that, we assume 5 minutes.",
  "Routing sends an estimated share of easier requests to a cheaper model: 75% for classification, 50% for chat, summarisation and RAG, 25% for code and agents. These shares are our estimates.",
  "Meterline's 20% committed-use discount is an assumption from the assignment brief.",
];

interface Leg {
  model: CatalogModel;
  share: number;
}

interface Plan {
  kind: "keep" | "switch" | "route";
  legs: Leg[];
}

interface LegDecision {
  useCache: boolean;
  useBatch: boolean;
}

const cents = (value: number) => Math.round(value * 100) / 100;
const money = (value: number) =>
  `$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function fitsContext(model: CatalogModel, line: WorkloadLine): boolean {
  return line.avgInputTokens + line.avgOutputTokens <= model.contextWindowTokens;
}

function legCost(leg: Leg, line: WorkloadLine, decision: LegDecision, asOf: string): number {
  return monthlyCost(leg.model, line, line.requestsPerMonth * leg.share, {
    useCache: decision.useCache,
    batchShare: decision.useBatch ? line.batchableShare : 0,
    asOf,
  });
}

/** Picks caching and batch for one leg only where they lower its cost. */
function bestDecision(leg: Leg, line: WorkloadLine, asOf: string): LegDecision {
  const options: LegDecision[] = [
    { useCache: false, useBatch: false },
    { useCache: true, useBatch: false },
    { useCache: false, useBatch: true },
    { useCache: true, useBatch: true },
  ];
  let best = options[0];
  for (const option of options.slice(1)) {
    if (legCost(leg, line, option, asOf) < legCost(leg, line, best, asOf)) best = option;
  }
  return best;
}

function planCost(plan: Plan, line: WorkloadLine, asOf: string, pick: (leg: Leg) => LegDecision) {
  return plan.legs.reduce((sum, leg) => sum + legCost(leg, line, pick(leg), asOf), 0);
}

function candidatePlans(current: CatalogModel, line: WorkloadLine): Plan[] {
  const fits = CATALOG.filter((model) => fitsContext(model, line));
  const qualifies = fits.filter((m) => meetsRequirement(m.tiers[line.taskType], line.qualityRequirement));
  const plans: Plan[] = [{ kind: "keep", legs: [{ model: current, share: 1 }] }];

  for (const model of qualifies) {
    if (model !== current) plans.push({ kind: "switch", legs: [{ model, share: 1 }] });
  }

  // Routing sends easy requests to a weaker model, so it is never offered for frontier-only work.
  if (line.qualityRequirement !== "must_stay_frontier") {
    const easyShare = ROUTING_EASY_SHARE[line.taskType];
    const easyModels = fits.filter((m) => meetsRequirement(m.tiers[line.taskType], "cheapest_that_works"));
    for (const primary of [current, ...qualifies.filter((m) => m !== current)]) {
      for (const easy of easyModels) {
        if (easy === primary) continue;
        plans.push({
          kind: "route",
          legs: [
            { model: primary, share: 1 - easyShare },
            { model: easy, share: easyShare },
          ],
        });
      }
    }
  }
  return plans;
}

function ref(model: CatalogModel, line: WorkloadLine): ModelRef {
  return {
    provider: model.provider,
    model: model.id,
    displayName: model.displayName,
    tier: model.tiers[line.taskType],
  };
}

const TIER_NOTES: Record<QualityTier, string> = {
  A: "frontier quality for this task",
  B: "a step below the leaders for this task",
  C: "fine for simpler work; test it on your own examples first",
  D: "weak evidence of quality for this task",
};

function tierNote(tier: QualityTier | null): string {
  return tier ? `Tier ${tier}: ${TIER_NOTES[tier]}` : "No current public score for this task";
}

function reasonFor(
  plan: Plan,
  line: WorkloadLine,
  current: CatalogModel,
  baseline: number,
  optimized: number,
): string {
  const task = TASK_TYPE_LABELS[line.taskType].toLowerCase();
  const requirement = QUALITY_REQUIREMENT_LABELS[line.qualityRequirement].toLowerCase();
  const pct = baseline > 0 ? Math.round(((baseline - optimized) / baseline) * 100) : 0;
  const [primary, easy] = plan.legs;

  if (plan.kind === "switch") {
    return `${primary.model.displayName} is tier ${primary.model.tiers[line.taskType]} for ${task}, which meets "${requirement}", and cuts this line's cost by ${pct}%.`;
  }
  if (plan.kind === "route") {
    const share = `${Math.round(easy.share * 100)}% of easier requests`;
    if (primary.model !== current) {
      return `Switching to ${primary.model.displayName} (tier ${primary.model.tiers[line.taskType]} for ${task}) and sending an estimated ${share} to ${easy.model.displayName} cuts this line's cost by ${pct}%.`;
    }
    return `Sending an estimated ${share} to ${easy.model.displayName} and keeping the rest on ${primary.model.displayName} cuts this line's cost by ${pct}%.`;
  }
  return pct > 0
    ? `Your current model is already the best fit; the savings come from how you call it.`
    : `Your current model and setup are already the cheapest option that meets "${requirement}".`;
}

function alternativesFor(
  chosen: Plan,
  plans: Plan[],
  line: WorkloadLine,
  current: CatalogModel,
  optimized: number,
  asOf: string,
): Alternative[] {
  const recommended = new Set(chosen.legs.map((leg) => leg.model));
  return plans
    .filter((plan) => plan.kind !== "route" && !recommended.has(plan.legs[0].model))
    .map((plan) => ({ plan, cost: planCost(plan, line, asOf, (leg) => bestDecision(leg, line, asOf)) }))
    .sort((a, b) => a.cost - b.cost)
    .slice(0, 3)
    .map(({ plan, cost }) => {
      const model = plan.legs[0].model;
      const difference = cost - optimized;
      const price = difference >= 0.005 ? `${money(difference)}/mo more than the recommendation` : "About the same cost";
      const mine = model === current ? " (your current model)" : "";
      return {
        ...ref(model, line),
        monthlyCost: cents(cost),
        tradeOff: `${price}${mine}. ${tierNote(model.tiers[line.taskType])}.`,
      };
    });
}

/**
 * The first part of the waterfall. A plan that routes from a model other than the user's current one
 * is really two changes, so it is shown as two steps: switch all traffic to the new main model, then
 * route the easy share. Each step starts from the cost the previous one left, so nothing is counted twice.
 */
function modelSteps(
  chosen: Plan,
  line: WorkloadLine,
  current: CatalogModel,
  baseline: number,
  afterModel: number,
  asOf: string,
): WaterfallStep[] {
  const plain = () => ({ useCache: false, useBatch: false });
  if (chosen.kind === "keep") {
    return [{ key: "model", label: "Switch model", monthlyCostAfter: cents(baseline), monthlySavings: 0, applied: false, detail: "Keeps your current model." }];
  }
  if (chosen.kind === "switch") {
    return [{ key: "model", label: "Switch model", monthlyCostAfter: cents(afterModel), monthlySavings: cents(baseline - afterModel), applied: true, detail: reasonFor(chosen, line, current, baseline, afterModel) }];
  }
  const [primary, easy] = chosen.legs;
  const routeStep = (from: number): WaterfallStep => ({
    key: "routing",
    label: "Route easy requests",
    monthlyCostAfter: cents(afterModel),
    monthlySavings: cents(from - afterModel),
    applied: true,
    detail: `Sends an estimated ${Math.round(easy.share * 100)}% of easier requests to ${easy.model.displayName}.`,
  });
  if (primary.model === current) return [routeStep(baseline)];

  const switched = planCost({ kind: "switch", legs: [{ model: primary.model, share: 1 }] }, line, asOf, plain);
  return [
    {
      key: "model",
      label: "Switch model",
      monthlyCostAfter: cents(switched),
      monthlySavings: cents(baseline - switched),
      applied: true,
      detail: `Moves all traffic to ${primary.model.displayName}, tier ${primary.model.tiers[line.taskType]} for this task.`,
    },
    routeStep(switched),
  ];
}

export function analyzeLine(line: WorkloadLine, asOf: string): LineResult {
  const current = getModel(line.provider, line.model);
  if (!current) throw new UnknownModelError(line.provider, line.model);

  const plans = candidatePlans(current, line);
  const best = (leg: Leg) => bestDecision(leg, line, asOf);
  const finalCosts = plans.map((plan) => planCost(plan, line, asOf, best));

  // Strictly cheaper wins, so ties keep the user's current model.
  let chosenIndex = 0;
  finalCosts.forEach((cost, i) => {
    if (cost < finalCosts[chosenIndex] - 1e-9) chosenIndex = i;
  });
  const chosen = plans[chosenIndex];
  const decisions = new Map(chosen.legs.map((leg) => [leg, best(leg)]));
  const decided = (leg: Leg) => decisions.get(leg)!;

  const baseline = planCost(plans[0], line, asOf, () => ({ useCache: false, useBatch: false }));
  const afterModel = planCost(chosen, line, asOf, () => ({ useCache: false, useBatch: false }));
  const afterCaching = planCost(chosen, line, asOf, (leg) => ({ ...decided(leg), useBatch: false }));
  const optimized = planCost(chosen, line, asOf, decided);

  const usesCache = chosen.legs.some((leg) => decided(leg).useCache);
  const usesBatch = chosen.legs.some((leg) => decided(leg).useBatch);
  const offPeakOnly = chosen.legs.every((leg) => !leg.model.batch && leg.model.offPeak);

  const steps: WaterfallStep[] = [
    ...modelSteps(chosen, line, current, baseline, afterModel, asOf),
    {
      key: "caching",
      label: "Prompt caching",
      monthlyCostAfter: cents(afterCaching),
      monthlySavings: cents(afterModel - afterCaching),
      applied: usesCache,
      detail: usesCache
        ? `Caches the repeated ${Math.round(line.repeatedPrefixShare * 100)}% of each prompt.`
        : "Not applied: no repeated prompt, no caching support, or it wouldn't save money.",
    },
    {
      key: "batch",
      label: offPeakOnly ? "Off-peak hours" : "Batch pricing",
      monthlyCostAfter: cents(optimized),
      monthlySavings: cents(afterCaching - optimized),
      applied: usesBatch,
      detail: usesBatch
        ? offPeakOnly
          ? `Moves the ${Math.round(line.batchableShare * 100)}% of requests that can wait to off-peak hours.`
          : `Sends the ${Math.round(line.batchableShare * 100)}% of requests that can wait through batch.`
        : "Not applied: no requests can wait, no discount is available, or it wouldn't save money.",
    },
  ];

  const routed = chosen.kind === "route" ? chosen.legs[1] : null;
  return {
    line,
    baselineMonthly: cents(baseline),
    optimizedMonthly: cents(optimized),
    monthlySavings: cents(baseline - optimized),
    annualSavings: cents((baseline - optimized) * 12),
    steps,
    plan: chosen.kind,
    recommendedModel: ref(chosen.legs[0].model, line),
    routedModel: routed ? { ...ref(routed.model, line), share: routed.share } : null,
    oneSentenceReason: reasonFor(chosen, line, current, baseline, optimized),
    topThreeAlternatives: alternativesFor(chosen, plans, line, current, optimized, asOf),
    withMeterlineMonthly: cents(optimized * (1 - METERLINE_DISCOUNT)),
  };
}

/** Analyses every line. `asOf` (YYYY-MM-DD) picks which prices apply, so results never depend on the clock. */
export function analyzeWorkload(lines: WorkloadLine[], asOf: string): CostReport {
  const results = lines.map((line) => analyzeLine(line, asOf));
  const sum = (pick: (r: LineResult) => number) => cents(results.reduce((t, r) => t + pick(r), 0));
  const baselineMonthly = sum((r) => r.baselineMonthly);
  const optimizedMonthly = sum((r) => r.optimizedMonthly);
  const monthlySavings = sum((r) => r.monthlySavings);
  const meterlineCost = sum((r) => r.withMeterlineMonthly);

  return {
    lines: results,
    baselineMonthly,
    optimizedMonthly,
    monthlySavings,
    annualSavings: sum((r) => r.annualSavings),
    isHighSavings: monthlySavings > HIGH_SAVINGS_MONTHLY,
    isMinimalSavings: monthlySavings < MINIMAL_SAVINGS_MONTHLY,
    meterline: {
      discount: METERLINE_DISCOUNT,
      monthlyCost: meterlineCost,
      extraMonthlySavings: cents(optimizedMonthly - meterlineCost),
    },
    assumptions: ASSUMPTIONS,
  };
}

export type Lever = "downgrade" | "routing" | "caching" | "batch";

export const LEVER_LABELS: Record<Lever, string> = {
  downgrade: "Model switch",
  routing: "Routing",
  caching: "Prompt caching",
  batch: "Batch or off-peak",
};

/** Dollars each lever saves across all lines. Adds up to the report's monthly savings, give or take rounding. */
export function leverBreakdown(report: CostReport): Record<Lever, number> {
  const totals: Record<Lever, number> = { downgrade: 0, routing: 0, caching: 0, batch: 0 };
  for (const line of report.lines) {
    for (const step of line.steps) {
      const lever: Lever = step.key === "model" ? "downgrade" : step.key;
      totals[lever] += step.monthlySavings;
    }
  }
  return Object.fromEntries(
    Object.entries(totals).map(([lever, value]) => [lever, Math.round(value * 100) / 100]),
  ) as Record<Lever, number>;
}
