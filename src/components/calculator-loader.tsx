"use client";

import dynamic from "next/dynamic";

// The form restores saved inputs from browser storage, which the server can't see,
// so it renders only in the browser. The placeholder reserves space to avoid layout shift.
const Calculator = dynamic(() => import("@/components/calculator").then((m) => m.Calculator), {
  ssr: false,
  loading: () => (
    <div className="min-h-[640px] border-2 border-ink bg-white p-5" aria-busy="true">
      <p className="text-ink-soft">Loading the calculator…</p>
    </div>
  ),
});

export function CalculatorLoader({ aiIntakeAvailable }: { aiIntakeAvailable: boolean }) {
  return <Calculator aiIntakeAvailable={aiIntakeAvailable} />;
}
