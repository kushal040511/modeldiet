import type { ReactNode, Ref } from "react";
import {
  LEVER_LABELS,
  leverBreakdown,
  type CostReport,
  type Lever,
  type LineResult,
} from "@/lib/cost/engine";
import { BRAND_NAME, PRICES_CHECKED_ON, REPO_URL } from "@/lib/constants";
import { formatMoney, formatPercent } from "@/lib/format";
import { getModel } from "@/lib/pricing/catalog";
import { QUALITY_REQUIREMENT_LABELS, TASK_TYPE_LABELS } from "@/lib/workload/schema";

export type SavingsBand = "high" | "minimal" | "middle";

export function savingsBand(report: CostReport): SavingsBand {
  return report.isHighSavings ? "high" : report.isMinimalSavings ? "minimal" : "middle";
}

function SummaryCard({ label, value, note, dark = false }: { label: string; value: string; note?: string; dark?: boolean }) {
  return (
    <div className={`border-2 border-ink p-4 ${dark ? "bg-ink text-white" : "bg-white"}`}>
      <p className={`text-sm font-semibold ${dark ? "text-white" : "text-ink-soft"}`}>{label}</p>
      <p className="mt-1 text-3xl font-extrabold tracking-tight tabular-nums">{value}</p>
      {note && <p className={`mt-1 text-sm ${dark ? "text-white" : "text-ink-soft"}`}>{note}</p>}
    </div>
  );
}

function LeverChart({ report }: { report: CostReport }) {
  const levers = leverBreakdown(report);
  const entries = (Object.keys(levers) as Lever[]).map((lever) => [lever, Math.max(levers[lever], 0)] as const);
  const max = Math.max(...entries.map(([, value]) => value), 0.01);
  return (
    <figure className="border-2 border-ink bg-white p-5">
      <figcaption className="text-lg font-extrabold">Where the savings come from</figcaption>
      <dl className="mt-4 space-y-3">
        {entries.map(([lever, value]) => (
          <div key={lever}>
            <div className="flex justify-between gap-4 text-sm">
              <dt className="font-semibold">{LEVER_LABELS[lever]}</dt>
              <dd className="tabular-nums">{formatMoney(value)}/mo</dd>
            </div>
            <div className="mt-1 h-3 bg-mint" aria-hidden="true">
              <div className="h-3 bg-ink" style={{ width: `${(value / max) * 100}%` }} />
            </div>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-sm text-ink-soft">
        Each lever starts from the cost left by the one before, so the bars add up to the total
        without counting anything twice.
      </p>
    </figure>
  );
}

function Waterfall({ result }: { result: LineResult }) {
  const max = Math.max(result.baselineMonthly, ...result.steps.map((s) => s.monthlyCostAfter), 0.01);
  const rows = [
    { label: "Today", cost: result.baselineMonthly, saving: null as number | null, applied: true },
    ...result.steps.map((s) => ({ label: s.label, cost: s.monthlyCostAfter, saving: s.monthlySavings, applied: s.applied })),
  ];
  return (
    <table className="w-full border-collapse text-sm">
      <caption className="sr-only">Monthly cost after each change, applied in order</caption>
      <thead>
        <tr className="border-b-2 border-ink text-left">
          <th scope="col" className="py-2 pr-2">Step</th>
          <th scope="col" className="py-2 pr-2 text-right">Saves</th>
          <th scope="col" className="py-2 pr-2 text-right">Cost after</th>
          <th scope="col" className="hidden w-2/5 py-2 sm:table-cell"><span className="sr-only">Chart</span></th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.label} className="border-b border-ink/30">
            <th scope="row" className={`py-2 pr-2 text-left font-semibold ${row.applied ? "" : "text-ink-soft"}`}>
              {row.label}
              {!row.applied && <span className="font-normal"> (not used)</span>}
            </th>
            <td className="py-2 pr-2 text-right tabular-nums">{row.saving === null ? "—" : formatMoney(row.saving)}</td>
            <td className="py-2 pr-2 text-right font-semibold tabular-nums">{formatMoney(row.cost)}</td>
            <td className="hidden py-2 sm:table-cell" aria-hidden="true">
              <div className="h-3 bg-ink" style={{ width: `${Math.max((row.cost / max) * 100, 0.5)}%` }} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function LineCard({ result, index }: { result: LineResult; index: number }) {
  const routed = result.routedModel;
  const current = getModel(result.line.provider, result.line.model);
  const staysOnCurrent = result.recommendedModel.model === result.line.model;
  const pct = result.baselineMonthly > 0 ? result.monthlySavings / result.baselineMonthly : 0;

  return (
    <article className="border-2 border-ink bg-white p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-lg font-extrabold">
          Workload {index + 1}: {TASK_TYPE_LABELS[result.line.taskType]}
        </h3>
        <span className="border-2 border-ink px-2 py-0.5 text-sm font-semibold">
          Quality: {QUALITY_REQUIREMENT_LABELS[result.line.qualityRequirement]}
        </span>
      </div>

      <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-ink-soft">Today</dt>
          <dd className="font-semibold">{current?.displayName}, {formatMoney(result.baselineMonthly)}/mo</dd>
        </div>
        <div>
          <dt className="text-ink-soft">Recommended</dt>
          <dd className="font-semibold">
            {result.plan === "keep" && `Keep ${result.recommendedModel.displayName}`}
            {result.plan === "switch" && `Switch to ${result.recommendedModel.displayName}`}
            {result.plan === "route" && routed &&
              `${staysOnCurrent ? "Keep" : "Use"} ${result.recommendedModel.displayName}, route ${formatPercent(routed.share)} to ${routed.displayName}`}
            , {formatMoney(result.optimizedMonthly)}/mo
          </dd>
        </div>
        <div>
          <dt className="text-ink-soft">Saves</dt>
          <dd className="font-semibold">{formatMoney(result.monthlySavings)}/mo ({formatPercent(pct)})</dd>
        </div>
      </dl>

      <p className="mt-3">{result.oneSentenceReason}</p>
      {result.plan !== "keep" && (
        <p className="mt-2 text-sm text-ink-soft">
          Quality tiers come from public benchmarks listed in{" "}
          <a href={`${REPO_URL}/blob/main/MODEL_TIERS.md`} className="underline">MODEL_TIERS.md</a>. Test the
          change on 10–20 of your own prompts before switching.
        </p>
      )}

      <div className="mt-4"><Waterfall result={result} /></div>

      {result.topThreeAlternatives.length > 0 && (
        <details className="mt-4">
          <summary className="cursor-pointer font-semibold">Compare the next three options</summary>
          <table className="mt-2 w-full border-collapse text-sm">
            <caption className="sr-only">Other models for this workload</caption>
            <thead>
              <tr className="border-b-2 border-ink text-left">
                <th scope="col" className="py-2 pr-2">Model</th>
                <th scope="col" className="py-2 pr-2 text-right">Per month</th>
                <th scope="col" className="py-2 pr-2">Tier</th>
                <th scope="col" className="py-2">Trade-off</th>
              </tr>
            </thead>
            <tbody>
              {result.topThreeAlternatives.map((alt) => (
                <tr key={`${alt.provider}/${alt.model}`} className="border-b border-ink/30 align-top">
                  <th scope="row" className="py-2 pr-2 text-left font-semibold">{alt.displayName}</th>
                  <td className="py-2 pr-2 text-right tabular-nums">{formatMoney(alt.monthlyCost)}</td>
                  <td className="py-2 pr-2">{alt.tier ?? "–"}</td>
                  <td className="py-2">{alt.tradeOff}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </article>
  );
}

const CTA_COPY: Record<SavingsBand, { title: string; body: string }> = {
  high: {
    title: `Capture more of it with ${BRAND_NAME}`,
    body: `At this scale, committed capacity and managed routing could lock these savings in. Leave your email and ${BRAND_NAME} will follow up to book a short call.`,
  },
  minimal: {
    title: "Your stack is already efficient",
    body: "We found less than $50 a month to save, and we won't invent more. Leave your email and we'll tell you when prices drop for the models you use.",
  },
  middle: {
    title: "Save this report",
    body: "Get a link to this report by email, so you can come back to it or share it with your team.",
  },
};

interface ResultsProps {
  report: CostReport;
  headingRef?: Ref<HTMLHeadingElement>;
  /** The save, share or sign-up controls. Left out on the public shared page. */
  actions?: ReactNode;
}

export function Results({ report, headingRef, actions }: ResultsProps) {
  const band = savingsBand(report);
  const pct = report.baselineMonthly > 0 ? report.monthlySavings / report.baselineMonthly : 0;
  const cta = CTA_COPY[band];

  return (
    <section aria-labelledby="results-heading" className="space-y-6">
      <h2 id="results-heading" ref={headingRef} tabIndex={-1} className="text-3xl font-extrabold tracking-tight sm:text-4xl">
        {band === "minimal"
          ? "You're already spending efficiently"
          : `You could save ${formatMoney(report.monthlySavings)} a month`}
      </h2>

      <div className="grid gap-3 sm:grid-cols-3">
        <SummaryCard label="You spend today" value={`${formatMoney(report.baselineMonthly)}/mo`} />
        <SummaryCard label="After the changes below" value={`${formatMoney(report.optimizedMonthly)}/mo`} />
        <SummaryCard
          label="You save"
          value={`${formatMoney(report.annualSavings)}/yr`}
          note={`${formatMoney(report.monthlySavings)} a month, ${formatPercent(pct)} of today's bill`}
        />
      </div>

      <div className="border-2 border-dashed border-ink bg-white p-4">
        <p className="font-semibold">
          With {BRAND_NAME} committed capacity: {formatMoney(report.meterline.monthlyCost)}/mo
        </p>
        <p className="text-sm text-ink-soft">
          A further {formatMoney(report.meterline.extraMonthlySavings)} a month, assuming a flat{" "}
          {formatPercent(report.meterline.discount)} discount. Kept separate: it is not counted in your savings above.
        </p>
      </div>

      {report.monthlySavings > 0 && <LeverChart report={report} />}

      {report.lines.map((result, i) => <LineCard key={i} result={result} index={i} />)}

      {actions && (
        <aside aria-labelledby="cta-heading" className={`border-2 border-ink p-5 ${band === "high" ? "bg-ink text-white" : "bg-white"}`}>
          <h3 id="cta-heading" className="text-xl font-extrabold">{cta.title}</h3>
          <p className="mt-1">{cta.body}</p>
          <div className="mt-4">{actions}</div>
        </aside>
      )}

      <details className="border-2 border-ink bg-white p-5">
        <summary className="cursor-pointer font-semibold">How we calculated this (no double-counting)</summary>
        <ol className="mt-3 list-decimal space-y-1 pl-5">
          <li><strong>Today:</strong> your current model at published list prices, including long-context surcharges.</li>
          <li><strong>Switch or route:</strong> the cheapest plan that meets your quality need, either one model for everything or easy requests sent to a cheaper model.</li>
          <li><strong>Prompt caching:</strong> priced on the new model&rsquo;s cache rates, not the old model&rsquo;s.</li>
          <li><strong>Batch or off-peak:</strong> applied to the requests that can wait, using each provider&rsquo;s rules on whether it combines with caching.</li>
          <li><strong>{BRAND_NAME}:</strong> shown separately and never counted as savings.</li>
        </ol>
        <p className="mt-3 font-semibold">Assumptions</p>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-ink-soft">
          {report.assumptions.map((a) => <li key={a}>{a}</li>)}
          <li>
            Prices were checked on {PRICES_CHECKED_ON}; every one links to its source in{" "}
            <a href={`${REPO_URL}/blob/main/PRICING_SOURCES.md`} className="underline">PRICING_SOURCES.md</a>.
          </li>
        </ul>
      </details>
    </section>
  );
}
