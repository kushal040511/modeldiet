"use client";

import { useId, useRef, useState } from "react";
import { WorkloadLineFields } from "@/components/workload-line-fields";
import { IntakeBox } from "@/components/intake-box";
import { ReportActions } from "@/components/report-actions";
import { Results, savingsBand } from "@/components/results";
import { analyzeWorkload, type CostReport } from "@/lib/cost/engine";
import type { IntakeDraft } from "@/lib/intake/schema";
import {
  draftToLine,
  emptyDraft,
  loadDrafts,
  MAX_LINES,
  PRESETS,
  saveDrafts,
  type DraftErrors,
  type DraftField,
  type LineDraft,
} from "@/lib/workload/draft";
import type { WorkloadLine } from "@/lib/workload/schema";

const browserStorage = () => (typeof window === "undefined" ? undefined : window.localStorage);

/** Prices are chosen by date, so the same inputs on the same day always give the same answer. */
const todayUtc = () => new Date().toISOString().slice(0, 10);

export function Calculator({ aiIntakeAvailable }: { aiIntakeAvailable: boolean }) {
  const [drafts, setDrafts] = useState<LineDraft[]>(() => loadDrafts(browserStorage()) ?? [emptyDraft()]);
  const [errors, setErrors] = useState<DraftErrors[]>([]);
  const [report, setReport] = useState<CostReport | null>(null);
  const [lines, setLines] = useState<WorkloadLine[]>([]);
  const [inferred, setInferred] = useState<Set<DraftField>[]>([]);
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  const formId = useId();

  function focusForm() {
    document.getElementById(`${formId}-0-provider`)?.focus();
  }

  function applyIntake(result: IntakeDraft[]) {
    update(result.map((r) => r.draft));
    setInferred(result.map((r) => new Set(r.inferred)));
    setErrors([]);
    setReport(null);
  }

  /** Editing a field the AI estimated means the user has checked it, so the badge goes. */
  function changeLine(index: number, next: LineDraft) {
    const before = drafts[index];
    const changed = (Object.keys(next) as DraftField[]).filter((f) => next[f] !== before[f]);
    if (inferred[index] && changed.length) {
      setInferred(inferred.map((set, i) => (i === index ? new Set([...set].filter((f) => !changed.includes(f))) : set)));
    }
    update(drafts.map((d, i) => (i === index ? next : d)));
  }

  function update(next: LineDraft[]) {
    setDrafts(next);
    saveDrafts(browserStorage(), next);
  }

  function applyPreset(presetLines: LineDraft[]) {
    update(presetLines.map((line) => ({ ...line })));
    setInferred([]);
    setErrors([]);
    setReport(null);
  }

  function calculate(event: React.FormEvent) {
    event.preventDefault();
    const results = drafts.map(draftToLine);
    const lineErrors = results.map((r) => (r.ok ? {} : r.errors));
    setErrors(lineErrors);
    if (results.some((r) => !r.ok)) {
      setReport(null);
      const firstBad = lineErrors.findIndex((e) => Object.keys(e).length > 0);
      const field = Object.keys(lineErrors[firstBad])[0];
      document.getElementById(`${formId}-${firstBad}-${field}`)?.focus();
      return;
    }
    const valid = results.map((r) => (r as { line: WorkloadLine }).line);
    setLines(valid);
    setReport(analyzeWorkload(valid, todayUtc()));
    requestAnimationFrame(() => resultsHeading.current?.focus());
  }

  return (
    <div className="space-y-10">
      {aiIntakeAvailable && <IntakeBox onExtracted={applyIntake} onFallback={focusForm} />}

      <section aria-labelledby={`${formId}-presets`} className="space-y-3">
        <h2 id={`${formId}-presets`} className="text-lg font-bold">
          Try an example, or enter your own numbers
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.lines)}
              className="border-2 border-ink bg-white p-3 text-left hover:bg-mint"
            >
              <span className="block font-bold">{preset.label}</span>
              <span className="block text-sm text-ink-soft">{preset.description}</span>
            </button>
          ))}
        </div>
      </section>

      <form onSubmit={calculate} noValidate className="space-y-5">
        {drafts.map((draft, index) => (
          <WorkloadLineFields
            key={index}
            idPrefix={`${formId}-${index}`}
            index={index}
            draft={draft}
            errors={errors[index] ?? {}}
            canRemove={drafts.length > 1}
            inferred={inferred[index]}
            onChange={(next) => changeLine(index, next)}
            onDuplicate={
              drafts.length < MAX_LINES
                ? () => update([...drafts.slice(0, index + 1), { ...draft }, ...drafts.slice(index + 1)])
                : null
            }
            onRemove={() => {
              update(drafts.filter((_, i) => i !== index));
              setErrors(errors.filter((_, i) => i !== index));
              setInferred(inferred.filter((_, i) => i !== index));
            }}
          />
        ))}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={drafts.length >= MAX_LINES}
            onClick={() => update([...drafts, emptyDraft()])}
            className="border-2 border-ink bg-white px-4 py-3 font-semibold disabled:opacity-50"
          >
            Add another workload
          </button>
          <button type="submit" className="bg-ink px-6 py-3 font-bold text-white">
            Find my savings
          </button>
        </div>
        <p className="text-sm text-ink-soft">
          Your inputs are saved in this browser only. Nothing is sent anywhere unless you save or share a report.
        </p>
      </form>

      <div aria-live="polite">
        {report && (
          <Results
            report={report}
            headingRef={resultsHeading}
            actions={<ReportActions key={JSON.stringify(lines)} lines={lines} band={savingsBand(report)} />}
          />
        )}
      </div>
    </div>
  );
}
