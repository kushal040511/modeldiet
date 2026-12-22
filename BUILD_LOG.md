## Day 1 — 2026-12-21
**Hours worked:** 1.5
**Shipped today:** Set up the ModelDiet Next.js 16 + TypeScript + Tailwind + Vitest scaffold on Node 24, added strict env parsing (safe AI_INTAKE_ENABLED kill switch), workload Zod schema with tests, health API route, landing shell, starter README, and got GitHub Actions CI passing on main. Also researched and added PRICING_SOURCES.md (a88f0c6) and MODEL_TIERS.md (e4f25d4). Built with Claude.
**Learned:** Why z.coerce.boolean() turns "false" into true, why .gitignore needs !.env.example, and that Resend's sandbox blocks sending to unverified emails without a domain (so Brevo free tier is better). Also that Mistral 5 Flash outscores Mistral Large 4 at under a third of the price, and that Groq's live price for GPT-OSS 120B is $0.33 input per 1M tokens, higher than its old changelog says.
**Stuck on:** The GitHub repo couldn't be created automatically because the browser was signed into a different account, and picking a $0 email/LLM stack without paying for a domain.
**Tomorrow:** Spot-check 5 prices and review the 6 judgment calls in MODEL_TIERS.md, verify Vercel /api/health if not done tonight, then build the deterministic cost engine and unit tests.

## Day 2 — 2026-12-22
**Hours worked:** 4
**Shipped today:** Built the 21-model pricing catalog (0e19f1d), cost levers (d8d93f3), deterministic cost engine (16ba4f0) and TESTS.md (d6b5409). In the evening, added form validation, example workloads and saved inputs (61869fc), then the workload form and results page with the savings waterfall (e7298b5). 117 passing tests and green CI. Built with Claude.
**Learned:** Why Meterline's 20% discount has to stay separate from the real optimisations. If it counted as savings, every bill would show at least 20% saved, and the "already efficient" result would almost never appear.
**Stuck on:** Interviews: 0 replies so far.
**Tomorrow:** Build the plain-English AI intake with the manual form as fallback, per-IP rate limits and the $5/day spend cap, and chase interview replies.
