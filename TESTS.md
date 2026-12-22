# Tests

Run them with `npm run test`. They use Vitest, need no API keys or network, and run in CI on every push to `main`.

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
