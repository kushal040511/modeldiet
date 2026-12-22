import type { Ref } from "react";
import type { CostReport, LineResult } from "@/lib/cost/engine";
import { BRAND_NAME } from "@/lib/constants";
import { formatMoney, formatPercent } from "@/lib/format";
import { TASK_TYPE_LABELS } from "@/lib/workload/schema";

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
  const staysOnCurrent = result.recommendedModel.model === result.line.model;
  return (
    <article className="border-2 border-ink bg-white p-5">
      <h3 className="text-lg font-extrabold">
        Workload {index + 1}: {TASK_TYPE_LABELS[result.line.taskType]}
      </h3>
      <p className="mt-1 text-ink-soft">
        {formatMoney(result.baselineMonthly)}/mo → {formatMoney(result.optimizedMonthly)}/mo
      </p>

      <p className="mt-4 font-semibold">
        {result.plan === "keep" && `Keep ${result.recommendedModel.displayName}.`}
        {result.plan === "switch" && `Switch to ${result.recommendedModel.displayName}.`}
        {result.plan === "route" && routed &&
          `${staysOnCurrent ? "Keep" : "Use"} ${result.recommendedModel.displayName} for harder requests and send about ${formatPercent(routed.share)} to ${routed.displayName}.`}
      </p>
      <p className="mt-1">{result.oneSentenceReason}</p>

      <div className="mt-4"><Waterfall result={result} /></div>

      {result.topThreeAlternatives.length > 0 && (
        <details className="mt-4">
          <summary className="cursor-pointer font-semibold">Other options</summary>
          <ul className="mt-2 space-y-2">
            {result.topThreeAlternatives.map((alt) => (
              <li key={`${alt.provider}/${alt.model}`}>
                <span className="font-semibold">{alt.displayName}</span>, {formatMoney(alt.monthlyCost)}/mo. {alt.tradeOff}
              </li>
            ))}
          </ul>
        </details>
      )}
    </article>
  );
}

export function Results({ report, headingRef }: { report: CostReport; headingRef: Ref<HTMLHeadingElement> }) {
  return (
    <section aria-labelledby="results-heading" className="space-y-6">
      <div className="border-2 border-ink bg-white p-5">
        <h2 id="results-heading" ref={headingRef} tabIndex={-1} className="text-3xl font-extrabold tracking-tight">
          {report.isMinimalSavings
            ? "You're already spending efficiently"
            : `You could save ${formatMoney(report.monthlySavings)} a month`}
        </h2>
        <p className="mt-2 text-lg">
          {formatMoney(report.baselineMonthly)}/mo today → {formatMoney(report.optimizedMonthly)}/mo
          {!report.isMinimalSavings && <> ({formatMoney(report.annualSavings)} a year)</>}
        </p>
        {report.isMinimalSavings && (
          <p className="mt-2 text-ink-soft">
            We found less than $50 a month to save, and we won&rsquo;t invent more. Your setup is close to the
            cheapest that meets your quality needs.
          </p>
        )}
      </div>

      {report.lines.map((result, i) => <LineCard key={i} result={result} index={i} />)}

      <aside className="border-2 border-ink bg-ink p-5 text-white">
        <h3 className="text-lg font-extrabold">With {BRAND_NAME} committed capacity</h3>
        <p className="mt-1">
          {formatMoney(report.meterline.monthlyCost)}/mo, a further {formatMoney(report.meterline.extraMonthlySavings)}{" "}
          off the optimised bill. This assumes a flat {formatPercent(report.meterline.discount)} discount and is not
          counted in the savings above.
        </p>
        {report.isHighSavings && (
          <p className="mt-3 font-semibold">
            At this scale, a short call with {BRAND_NAME} could lock these savings in.
          </p>
        )}
      </aside>

      <details>
        <summary className="cursor-pointer font-semibold">How we calculated this</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-ink-soft">
          <li>Each change starts from the cost left by the one before, so no saving is counted twice.</li>
          {report.assumptions.map((a) => <li key={a}>{a}</li>)}
          <li>Prices and quality tiers come from the sources listed in this project&rsquo;s repository.</li>
        </ul>
      </details>
    </section>
  );
}
