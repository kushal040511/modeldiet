import { CATALOG, PROVIDER_LABELS, PROVIDERS, type Provider } from "@/lib/pricing/catalog";
import type { DraftErrors, DraftField, LineDraft } from "@/lib/workload/draft";
import {
  QUALITY_REQUIREMENT_LABELS,
  QUALITY_REQUIREMENTS,
  TASK_TYPE_LABELS,
  TASK_TYPES,
} from "@/lib/workload/schema";

interface Props {
  idPrefix: string;
  index: number;
  draft: LineDraft;
  errors: DraftErrors;
  canRemove: boolean;
  onChange: (draft: LineDraft) => void;
  onRemove: () => void;
  onDuplicate: (() => void) | null;
  /** Fields the AI intake filled in by guessing, so the user knows to check them. */
  inferred?: ReadonlySet<DraftField>;
}

const inputClass = "mt-1 w-full border-2 border-ink bg-white px-3 py-2 aria-[invalid=true]:border-tomato";

export function WorkloadLineFields({ idPrefix, index, draft, errors, canRemove, onChange, onRemove, onDuplicate, inferred }: Props) {
  const id = (field: DraftField) => `${idPrefix}-${field}`;
  const set = (field: DraftField, value: string) => onChange({ ...draft, [field]: value });
  const models = CATALOG.filter((m) => m.provider === draft.provider);

  const describe = (field: DraftField, hint?: string) => {
    const ids = [hint ? `${id(field)}-hint` : "", errors[field] ? `${id(field)}-error` : ""].filter(Boolean);
    return ids.length ? ids.join(" ") : undefined;
  };

  const badge = (field: DraftField) =>
    inferred?.has(field) ? (
      <span className="ml-2 bg-tomato px-1.5 py-0.5 text-xs font-bold text-white">Estimated by AI, check it</span>
    ) : null;

  const errorText = (field: DraftField) =>
    errors[field] ? (
      <p id={`${id(field)}-error`} className="mt-1 text-sm font-semibold text-tomato">
        {errors[field]}
      </p>
    ) : null;

  const numberField = (field: DraftField, label: string, hint?: string) => (
    <div>
      <label htmlFor={id(field)} className="font-semibold">{label}{badge(field)}</label>
      {hint && <p id={`${id(field)}-hint`} className="text-sm text-ink-soft">{hint}</p>}
      <input
        id={id(field)}
        inputMode="numeric"
        autoComplete="off"
        value={draft[field]}
        onChange={(e) => set(field, e.target.value)}
        aria-invalid={errors[field] ? true : undefined}
        aria-describedby={describe(field, hint)}
        className={inputClass}
      />
      {errorText(field)}
    </div>
  );

  const percentField = (field: DraftField, label: string, hint: string) => {
    const value = Number(draft[field]);
    return (
      <div>
        {numberField(field, label, hint)}
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={Number.isFinite(value) ? Math.min(Math.max(value, 0), 100) : 0}
          onChange={(e) => set(field, e.target.value)}
          aria-label={`${label} slider`}
          className="mt-2 w-full accent-ink"
        />
      </div>
    );
  };

  return (
    <fieldset className="border-2 border-ink bg-white p-5">
      <legend className="px-2 text-lg font-extrabold">Workload {index + 1}</legend>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={id("provider")} className="font-semibold">Provider{badge("provider")}</label>
          <select
            id={id("provider")}
            value={draft.provider}
            onChange={(e) => {
              const provider = e.target.value as Provider;
              const first = CATALOG.find((m) => m.provider === provider);
              onChange({ ...draft, provider, model: first?.id ?? "" });
            }}
            className={inputClass}
          >
            {PROVIDERS.map((p) => <option key={p} value={p}>{PROVIDER_LABELS[p]}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor={id("model")} className="font-semibold">Model{badge("model")}</label>
          <select
            id={id("model")}
            value={draft.model}
            onChange={(e) => set("model", e.target.value)}
            aria-invalid={errors.model ? true : undefined}
            aria-describedby={describe("model")}
            className={inputClass}
          >
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.displayName} (${m.rates.inputPer1M} in / ${m.rates.outputPer1M} out per 1M)
              </option>
            ))}
          </select>
          {errorText("model")}
        </div>

        <div>
          <label htmlFor={id("taskType")} className="font-semibold">What it does{badge("taskType")}</label>
          <select id={id("taskType")} value={draft.taskType} onChange={(e) => set("taskType", e.target.value)} className={inputClass}>
            {TASK_TYPES.map((t) => <option key={t} value={t}>{TASK_TYPE_LABELS[t]}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor={id("qualityRequirement")} className="font-semibold">Quality you need{badge("qualityRequirement")}</label>
          <select
            id={id("qualityRequirement")}
            value={draft.qualityRequirement}
            onChange={(e) => set("qualityRequirement", e.target.value)}
            className={inputClass}
          >
            {QUALITY_REQUIREMENTS.map((q) => <option key={q} value={q}>{QUALITY_REQUIREMENT_LABELS[q]}</option>)}
          </select>
        </div>

        {numberField("requestsPerMonth", "Requests per month")}
        {numberField("avgInputTokens", "Input tokens per request", "On average, including the system prompt.")}
        {numberField("avgOutputTokens", "Output tokens per request", "On average.")}
        {percentField("repeatedPrefixPercent", "Repeated prompt (%)", "Share of each prompt that's identical every time, such as instructions.")}
        {percentField("batchablePercent", "Can wait up to a day (%)", "Share of requests that don't need an instant answer.")}
      </div>

      <div className="mt-4 flex gap-4">
        {onDuplicate && (
          <button type="button" onClick={onDuplicate} className="text-sm font-semibold underline">
            Duplicate workload {index + 1}
          </button>
        )}
        {canRemove && (
          <button type="button" onClick={onRemove} className="text-sm font-semibold underline">
            Remove workload {index + 1}
          </button>
        )}
      </div>
    </fieldset>
  );
}
