"use client";

import { useId, useState } from "react";
import type { SavingsBand } from "@/components/results";
import { SPEND_BAND_LABELS, SPEND_BANDS } from "@/lib/reports/schema";
import type { WorkloadLine } from "@/lib/workload/schema";

const INTENT = { high: "call", minimal: "price_alert", middle: "save" } as const;
const BUTTON = { high: "Book a call with Meterline", minimal: "Tell me when prices drop", middle: "Email me this report" };

type ApiResult = { ok: boolean; message?: string; id?: string; path?: string; emailSent?: boolean };

async function post(url: string, body: unknown): Promise<ApiResult> {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
    return (await response.json()) as ApiResult;
  } catch {
    return { ok: false, message: "We couldn't reach the server. Please try again." };
  }
}

export function ReportActions({ lines, band }: { lines: WorkloadLine[]; band: SavingsBand }) {
  const id = useId();
  const [reportPath, setReportPath] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const [done, setDone] = useState(false);

  async function ensureReport(): Promise<string | null> {
    if (reportPath) return reportPath;
    const result = await post("/api/reports", { lines });
    if (!result.ok || !result.path) {
      setMessage({ error: true, text: result.message ?? "We couldn't save your report." });
      return null;
    }
    setReportPath(result.path);
    return result.path;
  }

  async function share() {
    setBusy(true);
    setMessage(null);
    const path = await ensureReport();
    setBusy(false);
    if (!path) return;
    const url = new URL(path, window.location.origin).toString();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  async function submitLead(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setMessage(null);
    const path = await ensureReport();
    if (!path) {
      setBusy(false);
      return;
    }
    const result = await post("/api/leads", {
      reportId: path.split("/").pop(),
      email: form.get("email"),
      company: form.get("company"),
      role: form.get("role"),
      spendBand: form.get("spendBand") || null,
      intent: INTENT[band],
      website: form.get("website"),
    });
    setBusy(false);
    if (!result.ok) {
      setMessage({ error: true, text: result.message ?? "Something went wrong. Please try again." });
      return;
    }
    setDone(true);
    setMessage({
      error: false,
      text: result.emailSent
        ? "Done. Check your inbox for the link."
        : "Saved. We couldn't send the email just now, so keep the link below.",
    });
  }

  const fullUrl = reportPath && typeof window !== "undefined" ? new URL(reportPath, window.location.origin).toString() : null;
  const field = "mt-1 w-full border-2 border-ink bg-white px-3 py-2 text-ink";

  return (
    <div className="space-y-4">
      {!done && (
        <form onSubmit={submitLead} className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor={`${id}-email`} className="font-semibold">Work email</label>
            <input id={`${id}-email`} name="email" type="email" required autoComplete="email" maxLength={254} className={field} />
          </div>
          <div>
            <label htmlFor={`${id}-company`} className="font-semibold">Company (optional)</label>
            <input id={`${id}-company`} name="company" autoComplete="organization" maxLength={100} className={field} />
          </div>
          <div>
            <label htmlFor={`${id}-role`} className="font-semibold">Role (optional)</label>
            <input id={`${id}-role`} name="role" autoComplete="organization-title" maxLength={100} className={field} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor={`${id}-band`} className="font-semibold">Monthly LLM spend (optional)</label>
            <select id={`${id}-band`} name="spendBand" defaultValue="" className={field}>
              <option value="">Prefer not to say</option>
              {SPEND_BANDS.map((b) => <option key={b} value={b}>{SPEND_BAND_LABELS[b]}</option>)}
            </select>
          </div>
          {/* Hidden from people and screen readers; bots that fill it in are ignored. */}
          <div aria-hidden="true" className="absolute -left-[9999px]">
            <label htmlFor={`${id}-website`}>Website</label>
            <input id={`${id}-website`} name="website" tabIndex={-1} autoComplete="off" />
          </div>
          <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
            <button type="submit" disabled={busy} className="border-2 border-current bg-white px-5 py-3 font-bold text-ink disabled:opacity-50">
              {busy ? "Saving…" : BUTTON[band]}
            </button>
            <p className="text-sm">We only use your email for this. Your public report never shows it.</p>
          </div>
        </form>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={share} disabled={busy} className="border-2 border-current px-4 py-2 font-semibold disabled:opacity-50">
          {copied ? "Link copied" : "Copy a shareable link"}
        </button>
        {fullUrl && (
          <a href={reportPath ?? undefined} className="break-all underline">{fullUrl}</a>
        )}
      </div>

      <p role="status" className={`font-semibold ${message?.error ? "inline-block bg-white px-2 py-1 text-tomato" : ""}`}>{message?.text}</p>
    </div>
  );
}
