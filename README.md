# ModelDiet

ModelDiet is a free, no-login tool for engineers and founders who build on LLM APIs. It will take a description of a workload and show which cheaper models and pricing options could cut the bill.

> **Status: in progress.** The project foundation is in place. The calculator is not built yet.

**Live URL:** [TODO]
**Demo video:** [TODO]

## Screenshots

[TODO: at least 3]

## Quick start

You need Node.js 24.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. The app runs without any keys.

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

## Deploy

[TODO]

## Decisions

[TODO: 5 trade-offs and why]
