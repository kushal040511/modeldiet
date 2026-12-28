# ModelDiet

ModelDiet is a free, no-login tool for engineers and founders who build on LLM APIs. Describe a workload in plain English or fill in a short form, and it shows which cheaper models, routing, prompt caching and batch pricing could cut the bill, with the maths shown. It's a lead-generation tool for Meterline (fictional), so big savings lead to a call and small ones get an honest "you're already efficient".

**Live URL:** https://modeldiet.vercel.app
**Demo video:** [TODO]

## Screenshots

<!-- TODO (Kushal): add 3+ screenshots of the deployed site: form, results, shared report -->

## Quick start

You need Node.js 24.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. The app runs without any keys: the calculator works fully, and the AI box, share links and emails stay off until their variables are set.

| Command | What it does |
| --- | --- |
| `npm run lint` | Checks code style |
| `npm run typecheck` | Generates route types, then checks TypeScript |
| `npm run test` | Runs the unit tests |
| `npm run build` | Creates a production build |

## Environment variables

Only `NEXT_PUBLIC_APP_URL` is visible in the browser. Everything else stays on the server.

| Variable | Purpose | Default |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | Public address of the app | `http://localhost:3000` |
| `AI_INTAKE_ENABLED` | Turns on the plain-English intake. Only `true` enables it. | `false` |
| `GROQ_API_KEY` | Key for the intake model | none |
| `GROQ_MODEL` | Intake model | `openai/gpt-oss-120b` |
| `LLM_DAILY_SPEND_CAP_USD` | Daily limit on intake spend. Cannot be set above 5. | `5` |
| `SUPABASE_URL` | Database address | none |
| `SUPABASE_SERVICE_ROLE_KEY` | Database key | none |
| `EMAIL_PROVIDER` | `brevo` or `resend` | `brevo` |
| `BREVO_API_KEY` | Brevo key | none |
| `BREVO_SENDER_EMAIL` | Address that reports are sent from | none |
| `BREVO_SENDER_NAME` | Name that reports are sent from | `ModelDiet` |
| `RESEND_API_KEY` | Resend key, if used instead of Brevo | none |
| `RESEND_FROM_EMAIL` | Address that reports are sent from with Resend | none |

## Deploy

1. **Supabase:** create a free project, open the SQL editor and run `supabase/schema.sql`. Copy the project URL and the service-role key (Project settings → API).
2. **Groq:** create a free API key at console.groq.com.
3. **Brevo:** create a free account, verify a sender address, and create an API key.
4. **Vercel:** import the GitHub repo (framework: Next.js, Node 24). Add the environment variables from the table above, with `AI_INTAKE_ENABLED=true` and `NEXT_PUBLIC_APP_URL` set to the production URL, then deploy.
5. Check `https://<your-app>/api/health`, run a description through the AI box, save a report and open the link in a private window.

The home page is prerendered, so changing an environment variable needs a redeploy to take effect.

## Decisions

1. **The engine is deterministic code; the LLM only fills the form.** An engineer who manages an LLM budget has to be able to check every number. The model reads text, the user reviews it, and plain TypeScript with 157 tests does the maths. The cost: the AI can't handle anything the form can't express.
2. **Model switching and routing are alternatives, not stacked.** For each line the engine prices "switch to model X" and "route the easy share to model Y" and keeps the cheaper one; caching and batch are then priced on the chosen model's rates. Stacking them would double-count savings. The cost: a mixed strategy that could be slightly cheaper is never shown.
3. **Meterline's 20% discount is shown separately and never counted as savings.** Otherwise every report would look like a win and the "you're already efficient" result would never appear. It costs some headline numbers, but it keeps the tool honest, and the people I interviewed said honesty is the main thing they need.
4. **Quality tiers are a published judgement, not a benchmark score.** Each model is placed A–D per task type in `MODEL_TIERS.md` with sources, and a "must stay frontier" requirement only allows tier A switches and never routes. Tiers are coarse and will date, so every recommendation tells the user to test on 10–20 of their own prompts first.
5. **Fail closed and stay free.** Without a database the AI is off, because the spend cap can't be enforced; the form always works. Everything runs on free tiers (Vercel, Supabase, Groq, Brevo). The trade-off is a few moving parts to configure, and free-tier limits (for example Brevo's daily email limit) that would need upgrading at scale (see `ARCHITECTURE.md`).

## Docs

`ARCHITECTURE.md` · `PROMPTS.md` · `TESTS.md` · `PRICING_SOURCES.md` · `MODEL_TIERS.md` · `BUILD_LOG.md` · `RETRO.md` · `GTM.md` · `UNIT_ECONOMICS.md` · `METRICS.md` · `LANDING_COPY.md` · `CUSTOMER_CONVERSATIONS.md`
