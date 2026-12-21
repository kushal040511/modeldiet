# Model quality tiers

Which models are good enough for which job. The cost engine only recommends a model if its tier for that task meets the user's quality requirement.

All scores were read on **2026-12-21**. Prices play no part in these tiers.

## What the tiers mean

| Tier | Meaning | Allowed when the user picks |
| --- | --- | --- |
| **A** | Frontier: in the leading group for this task | Must stay frontier, Good enough is fine, Cheapest that works |
| **B** | Strong: a clear step below the leaders | Good enough is fine, Cheapest that works |
| **C** | Capable: fine for simpler work, test it first | Cheapest that works |
| **D** | Weak evidence of quality for this task | Never recommended |
| **–** | No current public score found | Never recommended |

**†** marks a judgment call. Each one is explained below.

## Tiers

| Model | Chat | Classification/ extraction | Summarisation | Code generation | RAG/Q&A | Agentic/ multi-step |
| --- | :-: | :-: | :-: | :-: | :-: | :-: |
| GPT-6.3 Astra | A | A | A | A | A | A |
| GPT-6.2 Sol | B | B | B | A | A | B |
| GPT-6.1 Terra | B | B | A† | B | B | B |
| GPT-6 Luna | C | C | B† | C | C† | D |
| Claude Fable 5.2 | A | A | A | A | A | A |
| Claude Opus 5.5 | A | A | A | A | A | B |
| Claude Sonnet 5.5 | B | B | A† | B | B | B |
| Claude Haiku 5.5 | C | C | B† | C | C | C |
| Gemini 4 Carbon | A | A | A | B | A | A |
| Gemini 4 Neon | A | A | A | A | A | A |
| Gemini 4 Hydrogen | A | A | A | B | A | A |
| Gemini 3.5 Flash-Lite | B | B | B | C† | – | – |
| Mistral Large 4 | C | C | C | D | C | C |
| Mistral 5 Flash | C | B | B | C | C | B |
| Mistral 5 Nano | C | C | C | C† | – | – |
| Ministral 3 3B | – | – | – | – | – | – |
| DeepSeek V4 Pro | B | B | B | C† | – | – |
| DeepSeek V4.1 Flash | C† | C† | C† | C | C† | B |
| GPT-OSS 120B (Groq) | D | D | D | D† | – | – |
| Qwen 3.8 27B (Groq) | C | C | C | C† | – | – |
| GPT-OSS 20B (Groq) | D | D | D | D† | – | – |

## How each task is scored

Cut-offs sit in gaps between groups of scores where there is one. The scores are public. **The cut-offs are our judgment.**

| Task | Evidence | A | B | C |
| --- | --- | --- | --- | --- |
| Chat | [Arena Text](https://arena.ai/leaderboard/chat/text) rating, from blind human votes | 1490+ | 1450+ | 1400+ |
| Classification/extraction | [Arena Instruction Following](https://arena.ai/leaderboard/chat/text/instruction-following) rating | 1490+ | 1440+ | 1400+ |
| Summarisation | Arena Instruction Following, then [AA-LCR v1.1](https://artificialanalysis.ai/evaluations/artificial-analysis-long-context-reasoning) for long documents | 1490+ | 1440+ | 1400+ |
| Code generation | [FrontierCode-AA 2.0](https://artificialanalysis.ai/evaluations/frontiercode-2-0), share of real repository tasks solved | 44%+ | 38%+ | 24%+ |
| RAG/Q&A | [AA-Omniscience v1.1](https://artificialanalysis.ai/evaluations/omniscience), which rewards correct facts and penalises made-up ones | 40+ | 25+ | 0+ |
| Agentic/multi-step | Average of [AutomationBench-AA v1.5](https://artificialanalysis.ai/evaluations/automationbench-aa) and [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1) | 70%+ | 60%+ | 35%+ |

## Scores behind the tiers

| Model | Arena Text | Arena Instruction | Arena Coding | FrontierCode | Automation-Bench | Terminal-Bench | Omniscience | AA-LCR |
| --- | --: | --: | --: | --: | --: | --: | --: | --: |
| GPT-6.3 Astra | 1552 | 1532 | 1582 | 48.4% | 82.4% | 66.2% | 43.2 | – |
| GPT-6.2 Sol | 1466 | 1459 | 1518 | 44.4% | 68.9% | 60.1% | 40.4 | – |
| GPT-6.1 Terra | 1475 | 1467 | 1536 | 42.1% | 64.0% | 56.6% | 29.6 | 82.7% |
| GPT-6 Luna | 1441 | 1434 | 1501 | 25.2% | 45.9% | 12.6% | -8.3 | 83.3% |
| Claude Fable 5.2 | 1506 | 1502 | 1531 | 48.8% | 81.3% | 61.6% | 66.8 | 83.3% |
| Claude Opus 5.5 | 1503 | 1512 | 1542 | 46.9% | 64.7% | 59.1% | 48.1 | 84.7% |
| Claude Sonnet 5.5 | 1473 | 1478 | 1516 | 41.9% | 69.3% | 65.2% | 30.5 | 82.7% |
| Claude Haiku 5.5 | 1423 | 1424 | 1490 | 34.9% | 45.9% | 33.3% | 12.3 | 82.7% |
| Gemini 4 Carbon | 1528 | 1537 | 1557 | 40.6% | 77.5% | 66.2% | 53.5 | – |
| Gemini 4 Neon | 1514 | 1517 | 1553 | 44.4% | 89.3% | 65.2% | 54.8 | – |
| Gemini 4 Hydrogen | 1495 | 1496 | 1516 | 39.0% | 85.4% | 55.1% | 46.3 | – |
| Gemini 3.5 Flash-Lite | 1455 | 1444 | 1502 | – | – | – | – | – |
| Mistral Large 4 | 1424 | 1427 | 1488 | 15.0% | 58.8% | 24.7% | 5.1 | – |
| Mistral 5 Flash | 1443 | 1444 | 1509 | 24.9% | 79.3% | 44.4% | 8.2 | – |
| Mistral 5 Nano | 1425 | 1417 | 1515 | – | – | – | – | – |
| Ministral 3 3B | – | – | – | – | – | – | – | – |
| DeepSeek V4 Pro | 1464 | 1461 | 1503 | – | – | – | – | – |
| DeepSeek V4.1 Flash | – | – | – | 28.4% | 75.8% | 53.0% | -0.5 | – |
| GPT-OSS 120B (Groq) | 1352 | 1323 | 1389 | – | – | – | – | – |
| Qwen 3.8 27B (Groq) | 1435 | 1424 | 1499 | – | – | – | – | – |
| GPT-OSS 20B (Groq) | 1318 | 1281 | 1368 | – | – | – | – | – |

Arena Coding is from [Arena's coding category](https://arena.ai/leaderboard/chat/text/coding). Artificial Analysis scores for Mistral Large 4 and Gemini 4 Hydrogen come from their model pages ([Large 4](https://artificialanalysis.ai/models/mistral-large-4), [Hydrogen](https://artificialanalysis.ai/models/gemini-4-hydrogen)).

## Judgment calls

1. **Classification has no direct benchmark here.** We found no current public benchmark covering these models on plain tagging or extraction. Following instructions is the closest stand-in, because most of these jobs come down to "return exactly this format".
2. **Summarisation is raised one tier for strong AA-LCR scores.** Six of our models have a score, and all fall between 82.7% and 84.7%. GPT-6 Luna matches Claude Fable 5.2. That suggests small models read long documents about as well as large ones, so those below A move up one tier.
3. **RAG for GPT-6 Luna and DeepSeek V4.1 Flash.** Both score below zero on Omniscience, meaning they often make up facts from memory. In RAG the facts are supplied, and Luna reads long documents well, so both get C rather than D. AA-LCR also lists an earlier DeepSeek V4.1 Flash at 84.0%. Use them only when answers must come from the supplied text.
4. **Code generation without a FrontierCode score.** We fall back to Arena Coding and never go above C, because votes on short answers say less than solved repository tasks.
5. **DeepSeek V4.1 Flash on chat, classification and summarisation.** It has no Arena rating. We use C because its [Intelligence Index](https://artificialanalysis.ai/leaderboards/models) score of 38 is above three models rated C or higher here: Mistral 5 Flash (37), Claude Haiku 5.5 (34) and GPT-6 Luna (24).
6. **Ministral 3 3B is never recommended.** It is the cheapest model in the catalog, but we found no current score for it. A low price is not evidence that it works.

## Results that may look wrong

- **Mistral Large 4 ranks at or below Mistral 5 Flash on every task.** Large 4 is the flagship by name, but the newer, cheaper Flash scores higher on all seven measures that cover both.
- **Gemini 4 Neon beats Gemini 4 Carbon on code and agentic work**, although Google calls Carbon its most capable reasoning model and charges more for it.
- **Claude Opus 5.5 is B for agentic work.** It scores 64.7% on AutomationBench, behind several cheaper models, so the average falls short of A.

## Limits

- **Effort level changes everything.** These are mostly scores at the highest reasoning setting. Gemini 4 Hydrogen solves 39.0% of FrontierCode tasks at its highest setting and 9.3% at low. Higher effort also produces more billed output tokens, so a cheaper price per token is not always a cheaper task.
- **Close Arena ratings are not real differences.** Newer models have fewer votes and wider error margins.
- **Public benchmarks are not your workload.** Test any recommended model on your own examples before switching.
- **Hosted versions can differ.** Arena may not test the exact version Groq serves.

## Benchmarks we chose not to use

| Benchmark | Why not |
| --- | --- |
| SWE-bench Verified | OpenAI [stopped reporting it](https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/) in February 2026 because of contamination and faulty tests |
| BFCL V4 | The [official leaderboard](https://gorilla.cs.berkeley.edu/leaderboard) shows a last update of December 2025, before almost all of these models |
| GPQA Diamond, IFBench | Artificial Analysis pages for [GPQA](https://artificialanalysis.ai/evaluations/gpqa-diamond) and [IFBench](https://artificialanalysis.ai/evaluations/ifbench) showed only DeepSeek entries from our list |
| LiveCodeBench, RULER | Not reviewed. FrontierCode and AA-LCR cover the same skills with current models |
