# Dev log

A technical changelog, newest first, taken from the git history. The day-by-day reflection (hours, what I learned, where I got stuck) is in `BUILD_LOG.md`.

## 2026-12-28
- Added this `DEVLOG.md` and linked the live URL in the README.

## 2026-12-25
- `a6c4d63` **fix:** when the plan moves to a new main model *and* routes easy requests, the waterfall now shows "Switch model" and "Route easy requests" as two steps. Before, the whole saving was credited to routing and the lever chart showed $0 for the model switch. Two new engine tests (157 total).
- `10b7be1` **docs:** `GTM.md` and `UNIT_ECONOMICS.md`.
- `fa44f6e` **docs:** `METRICS.md` and `LANDING_COPY.md`.
- Infrastructure: created the Supabase project (US East, next to Vercel's default region) and ran `supabase/schema.sql`; created the Groq key; set the non-secret Vercel environment variables.

## 2026-12-23
- `83c20e3` **feat:** summary cards, lever chart, quality badges and a trust note on the results page.
- `f0122ce` **feat:** Supabase schema with atomic per-IP rate limits and a reserve-then-release daily LLM spend cap.
- `c019e1e` **feat:** plain-English intake on Groq GPT-OSS 120B with strict JSON output, Zod re-validation, timeouts and fallback to the form.
- `05be99f` **feat:** report saving, lead capture and transactional email routes (Brevo, Resend as an alternative).
- `d81c440` **feat:** AI intake box, share links, lead form and the public report page with a dynamic OG image.
- `ff6bc5c` **fix:** error chips on the dark lead panel had low contrast; moved them to a white chip.
- `ac25bda` **docs:** `ARCHITECTURE.md`, `PROMPTS.md`, deploy steps, the five Decisions, and the full test list.

## 2026-12-22
- `0e19f1d` **feat:** pricing catalog for 21 models across six providers, with tests that check it against `PRICING_SOURCES.md`.
- `d8d93f3` **feat:** pricing levers: prompt caching (hit rate from request frequency vs. cache lifetime), batch, DeepSeek off-peak, long-context price cliffs.
- `16ba4f0` **feat:** deterministic cost engine with a no-double-counting savings waterfall.
- `61869fc` **feat:** form drafts, validation, example workloads and inputs saved in local storage.
- `e7298b5` **feat:** workload form and results page.

## 2026-12-21
- `5b88711` **chore:** Next.js 16 + TypeScript + Tailwind + Vitest scaffold on Node 24.
- `9f5f149` **feat:** strict environment parsing; the `$5` daily cap cannot be configured higher.
- `060464c` **feat:** workload line schema (task types, quality requirements).
- `6083b35` **ci:** GitHub Actions runs lint, type-check, tests and build on every push to `main`.
- `a88f0c6`, `e4f25d4` **docs:** `PRICING_SOURCES.md` and `MODEL_TIERS.md`.
