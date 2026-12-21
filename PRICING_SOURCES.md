# Pricing sources

Every price the cost engine uses, in US dollars per 1M tokens. Each one was read from the provider's own live page on the date shown.

**How to read this file**
- Prices are standard, global, pay-as-you-go API rates. Regional surcharges, priority tiers and negotiated discounts are left out.
- "Write" is the cost of storing a prefix in the cache. "Read" is the cost of reusing it. Where a provider charges nothing extra to write, the write price equals the normal input price.
- Meterline's 20% committed-use discount is an assumption from the assignment brief, not a published price.

## OpenAI
- GPT-6.3 Astra: input $8.00 / output $40.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-21 (flagship)
- Prompt caching: write $10.00 / read $0.40 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-21 (GPT-6.3 Astra, 30-minute write; 12-hour write is $20.00)
- GPT-6.2 Sol: input $2.00 / output $10.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-21 (mid-tier)
- Prompt caching: write $2.50 / read $0.10 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-21 (GPT-6.2 Sol, 30-minute write; 12-hour write is $5.00)
- GPT-6.1 Terra: input $1.00 / output $5.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-21 (lower mid-tier)
- Prompt caching: write $1.25 / read $0.05 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-21 (GPT-6.1 Terra, 30-minute write; 12-hour write is $2.50)
- GPT-6 Luna: input $0.10 / output $0.50 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-21 (smallest)
- Prompt caching: write $0.125 / read $0.01 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-21 (GPT-6 Luna, 30-minute write; 12-hour write is $0.25)
- Batch: 50% off input, output, cache writes and cache reads, so batch and caching stack — https://developers.openai.com/api/docs/pricing — checked 2026-12-21
- Long context: above 272,000 input tokens (cached tokens count), the whole request costs 2x for input and cache, and 1.5x for output — https://developers.openai.com/api/docs/pricing — checked 2026-12-21

## Anthropic
- Claude Fable 5.2: input $8.00 / output $40.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21 (flagship)
- Prompt caching: write $10.00 / read $0.20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21 (Claude Fable 5.2, 5-minute write; 1-hour write is $16.00)
- Claude Opus 5.5: input $4.00 / output $20.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21 (upper tier)
- Prompt caching: write $5.00 / read $0.20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21 (Claude Opus 5.5, 5-minute write; 1-hour write is $8.00)
- Claude Sonnet 5.5: input $2.00 / output $10.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21 (mid-tier)
- Prompt caching: write $2.50 / read $0.10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21 (Claude Sonnet 5.5, 5-minute write; 1-hour write is $4.00)
- Claude Haiku 5.5, prompts up to 100,000 tokens: input $0.10 / output $0.50 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21 (smallest)
- Prompt caching: write $0.125 / read $0.01 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21 (Claude Haiku 5.5 up to 100,000 tokens, 5-minute write; 1-hour write is $0.20)
- Claude Haiku 5.5, prompts over 100,000 tokens: input $0.50 / output $2.50 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21
- Prompt caching: write $0.625 / read $0.05 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21 (Claude Haiku 5.5 over 100,000 tokens, 5-minute write; 1-hour write is $1.00)
- Batch: 50% off input and output, and it combines with caching — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21
- Long context: only Haiku 5.5 has a cliff. Over 100,000 prompt tokens (cached tokens count), the whole request costs 5x. The other three models have no surcharge up to 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21
- Token counts: these models use a newer tokenizer that yields roughly 30% more tokens than Sonnet 4.6 and earlier for the same text — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21

## Google (Gemini)
- Gemini 4 Carbon: input $4.00 / output $20.00 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-21 (flagship)
- Prompt caching: write $4.00 / read $0.20 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-21 (Gemini 4 Carbon; $5.00 write from 2027-01-12)
- Gemini 4 Neon: input $3.00 / output $15.00 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-21 (upper tier)
- Prompt caching: write $3.00 / read $0.15 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-21 (Gemini 4 Neon; $3.75 write from 2027-01-12)
- Gemini 4 Hydrogen: input $1.50 / output $7.50 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-21 (mid-tier)
- Prompt caching: write $1.50 / read $0.075 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-21 (Gemini 4 Hydrogen; $1.875 write from 2027-01-12)
- Gemini 3.5 Flash-Lite: input $0.30 / output $2.50 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-21 (smallest)
- Prompt caching: write $0.30 / read $0.03 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-21 (Gemini 3.5 Flash-Lite; explicit caches also cost $1.00 per 1M tokens per hour to store)
- Batch: 50% off input, output and cache reads. Batch and caching stack — https://aistudio.google.com/docs/pricing — checked 2026-12-21
- Upcoming change: from 2027-01-12, cache writes on all Gemini 4 models cost 1.25x the input price. Until then there is no write fee — https://aistudio.google.com/docs/pricing — checked 2026-12-21
- Long context: no surcharge is listed for these four models — https://aistudio.google.com/docs/pricing — checked 2026-12-21

## Mistral
- Mistral Large 4: input $0.70 / output $2.10 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-21 (flagship)
- Prompt caching: write $0.70 / read $0.07 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-21 (Mistral Large 4; no separate write fee listed)
- Mistral 5 Flash: input $0.21 / output $0.60 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-21 (mid-tier, public preview)
- Prompt caching: write $0.21 / read $0.025 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-21 (Mistral 5 Flash; no separate write fee listed)
- Mistral 5 Nano: input $0.105 / output $0.30 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-21 (small, public preview)
- Prompt caching: write $0.105 / read $0.0125 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-21 (Mistral 5 Nano; no separate write fee listed)
- Ministral 3 3B: input $0.10 / output $0.10 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-21 (smallest)
- Ministral 3 3B has no cached price listed, so the engine gives it no caching savings — https://docs.mistral.ai/inference/pricing — checked 2026-12-21
- Batch: 50% off input, output and cached input, so batch and caching stack — https://docs.mistral.ai/inference/pricing — checked 2026-12-21
- Long context: no surcharge is listed for these models — https://docs.mistral.ai/inference/pricing — checked 2026-12-21

## DeepSeek
- DeepSeek V4 Pro, peak: input $1.32 / output $3.96 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-21 (larger model)
- Prompt caching: write $1.32 / read $0.044 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-21 (DeepSeek V4 Pro, peak; no write fee)
- DeepSeek V4 Pro, off-peak: input $0.66 / output $1.98 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-21
- Prompt caching: write $0.66 / read $0.022 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-21 (DeepSeek V4 Pro, off-peak; no write fee)
- DeepSeek V4.1 Flash, peak: input $0.30 / output $1.20 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-21 (smaller model)
- Prompt caching: write $0.30 / read $0.006 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-21 (DeepSeek V4.1 Flash, peak; no write fee)
- DeepSeek V4.1 Flash, off-peak: input $0.15 / output $0.60 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-21
- Prompt caching: write $0.15 / read $0.003 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-21 (DeepSeek V4.1 Flash, off-peak; no write fee)
- Peak hours: 01:00–04:00 and 06:00–10:00 UTC, Monday to Friday, except Chinese public holidays. That is 35 of 168 hours a week, so off-peak is the usual rate — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-21
- Batch: no batch API is listed. Work that can wait can move to off-peak hours instead — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-21
- Only two models are offered, so DeepSeek has no separate mid-tier.

## Groq (hosted open-weight models)
- GPT-OSS 120B: input $0.33 / output $0.71 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-21 (largest)
- Prompt caching: write $0.33 / read $0.17 per 1M tokens — https://console.groq.com/docs/model/openai/gpt-oss-120b — checked 2026-12-21 (GPT-OSS 120B; no write fee)
- Qwen 3.8 27B: input $0.80 / output $4.00 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-21 (mid-size, preview)
- Qwen 3.8 27B is not on the prompt caching list (https://console.groq.com/docs/prompt-caching) or the batch list, so the engine applies neither — https://console.groq.com/docs/batch — checked 2026-12-21
- GPT-OSS 20B: input $0.17 / output $0.36 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-21 (smallest)
- Prompt caching: write $0.17 / read $0.09 per 1M tokens — https://console.groq.com/docs/model/openai/gpt-oss-20b — checked 2026-12-21 (GPT-OSS 20B; no write fee)
- Batch: 50% off both GPT-OSS models. It does not stack with caching: every batch token is billed at the batch rate, cached or not — https://console.groq.com/docs/batch — checked 2026-12-21
- Llama models on Groq have no public price (contact sales), so they are left out — https://console.groq.com/docs/models — checked 2026-12-21

## Conflicts found, and what we used

- **Groq:** search results and older copies of the docs still show GPT-OSS 120B at $0.15 / $0.60. The live models page and model page both show $0.33 / $0.71, so we use those.
- **Mistral:** a marketing page still quotes Mistral Large at $0.50 / $1.50. The pricing docs show $0.70 / $2.10, so we use the docs.
- **DeepSeek:** a September post said V4 Pro requests would be sent to V4.1 Flash. The pricing page still lists V4 Pro as its own model with its own price, so we follow the pricing page.

## Not confirmed

- Whether any provider guarantees a cache hit. Mistral and Groq say hits are not guaranteed, so caching savings are a best case.
- Minimum prompt lengths for caching. The engine should tell users that short prompts may not qualify.
