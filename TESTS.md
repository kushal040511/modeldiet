# Tests

Run them with `npm run test` (157 tests in 13 files). Run one file with `npx vitest run <path>`. They use Vitest, need no API keys or network, and run in CI on every push to `main`.

## Pricing catalog — `src/lib/pricing/__tests__/catalog.test.ts`

- Every model's prices match `PRICING_SOURCES.md`, including cache prices and the Gemini 4 write fee that starts on 2027-01-12.
- The catalog has exactly the models in that file, no more and no fewer.
- Claude Haiku 5.5's over-100,000-token prices and DeepSeek's off-peak prices match the file.
- Every model's six task tiers match `MODEL_TIERS.md`.
- Lookups work, ids are unique, and models with no score or tier D are never returned as options.

## Pricing levers — `src/lib/cost/__tests__/levers.test.ts`

- The cache hit estimate behaves sensibly at no traffic, heavy traffic and one request per cache lifetime.
- OpenAI's 272,000-token cliff doubles input and cache prices and raises output 1.5x for the whole request.
- Gemini 4 cache writes rise to 1.25x input on 2027-01-12.
- Plain input and output pricing, batch at half price, the DeepSeek peak/off-peak blend, cache writes charged only on misses, and models without caching.

## Cost engine — `src/lib/cost/__tests__/engine.test.ts`

- **No double counting:** for every task and quality requirement, the waterfall steps add up to the total saving.
- **Caching uses the new model's prices**, not the old model's.
- **Switch and routing are separate steps:** when the plan moves to a new main model and also routes easy requests, the waterfall shows "Switch model" then "Route easy requests", each starting from the cost the previous one left, and the lever chart credits both.
- **Never a negative saving:** checked for all 21 models × 6 tasks × 3 requirements.
- **"Must stay frontier"** never routes and only switches to tier A models, but still finds a cheaper tier A model when there is one.
- **Context window:** a 200,000-token workload is never sent to a 131,072-token Groq model.
- **Long-context cliffs:** OpenAI over 272,000 tokens and Claude Haiku 5.5 over 100,000.
- **Groq** batch and caching don't stack; **Anthropic, Mistral, Google and OpenAI** do.
- **DeepSeek** uses off-peak hours, since it has no batch API.
- **Gemini 4** costs more after its 2027-01-12 cache write fee.
- **Honest results:** an efficient workload shows under $50 a month and is flagged as such; a large one shows over $1,000.
- **Meterline's 20%** is reported separately and never counted as savings.
- Multi-line totals equal the sum of the lines; the same input always gives the same answer; unknown models are rejected; every line gets a reason and three alternatives.

## Validating LLM output — `src/lib/intake/__tests__/schema.test.ts`

These check what the intake model returns before anything reaches the form.

- **Valid output is accepted** and turned into form drafts that pass the same validation as typed input.
- **Rejected:** text that isn't JSON, a share above 1, negative tokens, a fractional request count, an unknown task type or provider, an extra field, an unknown "inferred" field name, and an empty or 11-line list.
- **Gaps are filled and flagged:** any field the model left null gets a default and is marked "Estimated by AI".
- **Model names:** "GPT 6.3 Astra" maps to the catalog id; an unknown model is swapped for a current one from the same provider and flagged.
- Never produces zero requests or zero input tokens.

## Intake flow and fallbacks — `src/lib/intake/__tests__/run.test.ts`

The LLM and database are mocked, so no key or network is needed.

- Returns reviewed drafts when everything works.
- **Falls back to the form** when the switch is off, the key or database is missing, the model replies with prose, the JSON breaks the schema, the reply is cut off, Groq returns an error, or the call times out.
- Rejects empty and over-long descriptions before spending anything.
- Stops at the rate limit without reserving spend, and at the daily cap without calling the LLM.
- Reserves the worst-case cost first, then hands back what wasn't used; a single worst-case call is far below the cap.

## Form input — `src/lib/workload/__tests__/schema.test.ts` and `draft.test.ts`

- The workload schema accepts valid lines and shares at both ends, and rejects shares outside 0–1, negative tokens, zero requests, unknown task types, blank models and numbers sent as text.
- Form text becomes a workload line with percentages as shares; blank, zero, fractional, negative, over-100% and unknown-model inputs get a clear message.
- All three presets are valid and can be analysed.
- Saved drafts restore after reload, and missing, broken, tampered or throwing storage is ignored.

## Reports, leads and email — `src/lib/reports/__tests__/schema.test.ts`, `src/lib/email/__tests__/send.test.ts`

- Saved reports reject unknown models and empty reports; lead requests reject bad emails, report ids and intents, and treat blank optional fields as missing.
- Brevo and Resend are called with the right request; a refused send throws so the route can say so; email is off until the chosen provider is fully set up.
- The report email links to the report and escapes anything that could be HTML.

## Server helpers and config — `src/lib/server/__tests__/client-key.test.ts`, `src/lib/__tests__/env.test.ts`, `src/lib/__tests__/constants.test.ts`, `src/app/api/health/route.test.ts`

- Rate-limit keys use the first forwarded IP, hashed, never stored raw, and keep scopes and visitors apart.
- The app builds with no variables set; only `AI_INTAKE_ENABLED=true` turns the AI on; empty values count as unset; config can lower the $5 daily cap but not raise it; a bad variable is named without printing its value.
- The health route reports the service as up.
