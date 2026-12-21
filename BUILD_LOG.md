## Day 1 — 2026-12-21
**Hours worked:** 1
**Shipped today:** Set up the ModelDiet Next.js 16 + TypeScript + Tailwind + Vitest scaffold on Node 24, added strict env parsing (safe AI_INTAKE_ENABLED kill switch), workload Zod schema with tests, health API route, landing shell, starter README, and got GitHub Actions CI passing on main. Built with Claude.
**Learned:** Why z.coerce.boolean() turns "false" into true, why .gitignore needs !.env.example, and that Resend's sandbox blocks sending to unverified emails without a domain (so Brevo free tier is better).
**Stuck on:** The GitHub repo couldn't be created automatically because the browser was signed into a different account, and picking a $0 email/LLM stack without paying for a domain.
**Tomorrow:** Read env.ts and schema.ts line by line, connect Vercel for the first live deploy if not done tonight, then build the verified 6-provider pricing catalog (OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq), model tiers, deterministic cost engine, and zero-double-counting tests.
