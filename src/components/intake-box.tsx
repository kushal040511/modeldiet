"use client";

import { useId, useState } from "react";
import { MAX_INTAKE_CHARS } from "@/lib/constants";
import type { IntakeResponse } from "@/lib/intake/run";
import type { IntakeDraft } from "@/lib/intake/schema";

interface Props {
  onExtracted: (lines: IntakeDraft[]) => void;
  /** Called when the AI can't help, so the page can move the user to the form. */
  onFallback: () => void;
}

const EXAMPLE =
  "We run a support bot on GPT-6.3 Astra, about 40k chats a month with a long system prompt, and a nightly job that tags 200k tickets.";

export function IntakeBox({ onExtracted, onFallback }: Props) {
  const id = useId();
  const [text, setText] = useState("");
  const [status, setStatus] = useState<{ kind: "idle" | "working" | "error" | "done"; message?: string }>({ kind: "idle" });

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setStatus({ kind: "working" });
    let result: IntakeResponse;
    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: text }),
        signal: AbortSignal.timeout(25_000),
      });
      result = (await response.json()) as IntakeResponse;
    } catch {
      result = { ok: false, reason: "failed", message: "We couldn't reach the server. Please fill in the form below instead." };
    }
    if (result.ok) {
      setStatus({ kind: "done", message: `Filled in ${result.lines.length} workload${result.lines.length > 1 ? "s" : ""}. Check the fields marked “Estimated by AI” before calculating.` });
      onExtracted(result.lines);
    } else {
      setStatus({ kind: "error", message: result.message });
      if (result.reason !== "empty" && result.reason !== "too_long") onFallback();
    }
  }

  return (
    <form onSubmit={submit} className="border-2 border-ink bg-white p-5" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="text-lg font-bold">Describe your workload in your own words</h2>
      <p id={`${id}-hint`} className="text-sm text-ink-soft">
        We&rsquo;ll fill in the form for you to check. For example: &ldquo;{EXAMPLE}&rdquo;
      </p>
      <label htmlFor={`${id}-text`} className="sr-only">Workload description</label>
      <textarea
        id={`${id}-text`}
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={MAX_INTAKE_CHARS}
        rows={4}
        aria-describedby={`${id}-hint ${id}-count`}
        className="mt-3 w-full border-2 border-ink px-3 py-2"
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <p id={`${id}-count`} className="text-sm text-ink-soft">
          {text.length.toLocaleString("en-US")} / {MAX_INTAKE_CHARS.toLocaleString("en-US")} characters. Don&rsquo;t include secrets or customer data.
        </p>
        <button type="submit" disabled={status.kind === "working" || text.trim() === ""} className="bg-ink px-5 py-3 font-bold text-white disabled:opacity-50">
          {status.kind === "working" ? "Reading…" : "Fill in the form for me"}
        </button>
      </div>
      <p role="status" className={`mt-2 text-sm font-semibold ${status.kind === "error" ? "text-tomato" : ""}`}>
        {status.message}
      </p>
    </form>
  );
}
