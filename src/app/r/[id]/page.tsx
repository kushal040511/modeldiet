import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Results } from "@/components/results";
import { APP_NAME } from "@/lib/constants";
import { formatMoney } from "@/lib/format";
import { loadReport } from "@/lib/reports/load";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const report = await loadReport((await params).id);
  if (!report) return { title: `Report not found | ${APP_NAME}` };
  const title = report.isMinimalSavings
    ? "This LLM stack is already efficient"
    : `This team could save ${formatMoney(report.monthlySavings)} a month on LLM APIs`;
  const description = `${formatMoney(report.baselineMonthly)}/mo today, ${formatMoney(report.optimizedMonthly)}/mo after switching models, caching and batching. Run your own numbers free with ${APP_NAME}.`;
  return {
    title: `${title} | ${APP_NAME}`,
    description,
    openGraph: { title, description, type: "website" },
    twitter: { card: "summary_large_image", title, description },
    robots: { index: false },
  };
}

/** Reads the report at request time, inside a Suspense boundary, so the page shell can still be prerendered. */
async function ReportContent({ params }: Props) {
  const report = await loadReport((await params).id);
  if (!report) notFound();
  return <Results report={report} />;
}

export default function ReportPage({ params }: Props) {
  return (
    <div className="mx-auto max-w-5xl px-5 py-6 sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-3 pb-6">
        <Link href="/" className="text-xl font-extrabold tracking-tight">{APP_NAME}</Link>
        <Link href="/" className="bg-ink px-4 py-2 font-bold text-white">Check your own LLM bill</Link>
      </header>
      <main className="space-y-6 pb-16">
        <p className="text-ink-soft">
          A shared {APP_NAME} report. It shows models, volumes and savings only, never who made it.
        </p>
        <Suspense fallback={<p className="min-h-[60vh] font-semibold">Loading the report…</p>}>
          <ReportContent params={params} />
        </Suspense>
        <p className="border-2 border-ink bg-white p-5 font-semibold">
          How much could your team save?{" "}
          <Link href="/" className="underline">Run your own numbers in two minutes, free and with no login.</Link>
        </p>
      </main>
    </div>
  );
}
