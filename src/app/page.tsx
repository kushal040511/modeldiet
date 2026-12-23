import { CalculatorLoader } from "@/components/calculator-loader";
import { CostLabel } from "@/components/cost-label";
import { APP_NAME, BRAND_NAME } from "@/lib/constants";
import { isAiIntakeAvailable, safeEnv } from "@/lib/env";
import { getDatabase } from "@/lib/server/db";

/** The AI box shows only when it can work: switch on, key set, and a database to enforce the spend cap. */
function aiIntakeIsOn(): boolean {
  const env = safeEnv();
  return env !== null && isAiIntakeAvailable(env) && getDatabase(env) !== null;
}

export default function Home() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl flex-col px-5 sm:px-8">
      <header className="py-6">
        <p className="text-xl font-extrabold tracking-tight">{APP_NAME}</p>
      </header>

      <main className="grid flex-1 items-center gap-12 py-8 lg:grid-cols-[1.2fr_1fr] lg:gap-16">
        <div>
          <h1 className="max-w-[12ch] text-5xl leading-[0.98] font-extrabold tracking-tight text-balance sm:text-7xl">
            Your LLM bill needs a diet.
          </h1>
          <p className="mt-6 max-w-[46ch] text-lg leading-relaxed text-ink-soft">
            Most teams pick one model at launch and never revisit it. Describe
            your workload and see which cheaper models would do the same job.
          </p>
          <p className="mt-6 text-ink-soft">
            Free, with no login. You&rsquo;ll see your results before we ask
            for anything.
          </p>
        </div>

        <CostLabel />
      </main>

      <section aria-label="Calculator" className="pb-16">
        <CalculatorLoader aiIntakeAvailable={aiIntakeIsOn()} />
      </section>

      <footer className="py-8 text-sm text-ink-soft">
        {APP_NAME} is a free tool from {BRAND_NAME}, a fictional company created
        for a take-home assignment.
      </footer>
    </div>
  );
}
