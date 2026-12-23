# Architecture

## System diagram

```mermaid
flowchart LR
  U[Visitor's browser]

  subgraph Vercel["Vercel (Next.js 16, one app)"]
    P["/ landing + calculator<br/>(static shell, client form)"]
    E["Cost engine<br/>src/lib/cost — pure TypeScript"]
    I["POST /api/intake"]
    R["POST /api/reports"]
    L["POST /api/leads"]
    S["/r/[id] shared report<br/>+ OG image"]
  end

  G[(Groq<br/>gpt-oss-120b)]
  DB[(Supabase Postgres<br/>reports · leads · rate_limits · llm_spend)]
  M[Brevo<br/>transactional email]

  U --> P
  P -- runs in the browser --> E
  U -- description --> I
  I -- rate limit + reserve spend --> DB
  I -- strict JSON schema --> G
  U -- workload lines --> R --> DB
  U -- email + report id --> L --> DB
  L --> M
  U -- shared link --> S
  S -- load lines, re-run engine --> DB
  S --> E
```

There is one deployable: a Next.js app on Vercel. Supabase, Groq and Brevo are optional. With none of them configured the calculator still works end to end; only the AI intake, share links and emails switch off.

## Data flow: plain English to report

1. **Describe.** The visitor types up to 1,200 characters. `POST /api/intake` validates the length, checks two rate limits (5/min, 30/day per hashed IP) and atomically reserves the worst-case cost of one call against a $5/day global cap in Postgres.
2. **Extract.** Groq is called with a strict JSON schema and temperature 0 (prompt in `PROMPTS.md`). The reply is parsed and re-validated with Zod; unused reserved spend is released.
3. **Review.** Valid lines are mapped into form drafts. Defaults for anything the model couldn't read are filled in and every estimated field is badged "Estimated by AI" until the user edits it. Any failure (switch off, timeout, bad JSON, schema error, cap reached) returns a plain message and the user stays on the manual form.
4. **Calculate.** Clicking "Find my savings" validates the form with the same schema as typed input and runs `analyzeWorkload` in the browser. The engine is deterministic: same lines and date in, same report out. No AI is involved from here on.
5. **Share or follow up.** "Copy a shareable link" stores only the workload lines and the pricing date (`POST /api/reports`, random 12-character id). The lead form stores the email against that report and sends the link by email. The CTA changes with the result: a call for savings over $1,000/mo, a price alert under $50/mo, otherwise "email me this report".
6. **Shared page.** `/r/[id]` loads the stored lines and re-runs the engine with the stored date, so a shared link shows the same numbers the creator saw. Contact details are never read on that path. The OG image shows the headline saving for link previews.

## Why this stack

| Choice | Why |
| --- | --- |
| Next.js + React + TypeScript | One codebase for the static page, the API routes and the OG image. The engine is plain TypeScript, so it runs in the browser (instant results, no server cost) and on the server for shared reports without duplication. |
| Tailwind | Fast to build a consistent, accessible UI without a component library adding weight. |
| Vitest | Fast, TypeScript-native, and the engine needs many small tests. |
| Vercel Hobby | Free, deploys from GitHub, and serves the static shell from a CDN. |
| Supabase Free | Postgres with row-level security and SQL functions, which is what atomic rate limits and the spend cap need. Tables are locked to the service role; the browser never talks to the database. |
| Groq, `gpt-oss-120b` | Free tier, very fast, supports strict structured output, and costs well under a cent per call when paid. |
| Brevo (Resend as a swap) | Free transactional email; the sender is behind a small interface, so switching provider is one env var. |

The whole stack costs $0 to run at assignment scale.

## Keeping LLM cost and latency bounded

- **One call per intake**, never per report. Reports, recommendations and shared pages never call an LLM.
- **Hard input and output limits:** 1,200 characters in, `max_completion_tokens` 3,000 out. A truncated reply is treated as a failure.
- **Reserve-then-release spend cap:** the worst case (about $0.004) is reserved atomically before the call; the actual cost replaces it afterwards. The global cap can be lowered by config but not raised above $5/day, and it fails closed without a database.
- **Rate limits** per hashed IP before any spend.
- **15-second timeout**, after which the user falls back to the form. Groq usually answers in one to two seconds.
- **Kill switch:** only `AI_INTAKE_ENABLED=true` turns the feature on, and the box is hidden unless the key and database are also configured.

## What I'd change for 10,000 reports a day

10,000 reports a day is about 7 a minute on average, with peaks perhaps 10x that. The calculator itself already scales, because it runs in the browser. What changes:

- **Intake spend.** If half of reports start with the AI box, that's about 5,000 calls a day: roughly $5 typical and $20 worst case. Raise the cap deliberately, add per-day alerts, and cache identical descriptions (hash → result) for a day.
- **Database writes.** The rate-limit and spend counters are single hot rows updated on every call. At peak that's fine for Postgres but they should move to Redis/Upstash (atomic `INCR` with TTL) to keep the database for reports and leads. Old `rate_limits` rows need a scheduled cleanup.
- **Shared pages.** Saved reports never change, so `/r/[id]` and its OG image should be fully cached (`"use cache"` keyed by id) and served from the CDN instead of hitting Postgres on every view.
- **Email.** Brevo's free tier allows 300 emails a day; at this scale email needs a paid plan or a queue with retries.
- **Abuse.** IP limits alone won't hold. Add a lightweight challenge (Cloudflare Turnstile) on intake and lead submission.
- **Observability.** Structured logs for intake outcomes (success, schema failure, timeout, cap), a daily spend dashboard and an alert at 80% of the cap.
- **Pricing freshness.** At that scale stale prices cost trust. Move the catalog from code to a table with a checked-on date per row and a weekly review job.
