# Go-to-market

ModelDiet is free. Its job is to put Meterline in front of teams whose LLM bill is big enough, and badly enough spent, that committed capacity and a routing gateway pay for themselves.

## Target user

**The founding or lead backend engineer at a seed to Series A SaaS company (5–40 people) that has one or two LLM features in production and an API bill between $2,000 and $30,000 a month.**

They chose the model at launch, usually a flagship, because it worked in the demo. Nobody owns the bill. They are technical enough to trust maths and to distrust marketing, and senior enough to sign a contract under $100k a year without a procurement process.

Not the target: hobbyists spending $20 a month (no savings to capture), and enterprises with a platform team that already negotiates capacity (no need for a free tool).

## The moment they need it

Something just made the bill visible:

- The monthly invoice jumped after a launch or a big customer, and the CEO or finance person asked "why is OpenAI our second-biggest cost?"
- A board or investor update needs gross margin, and the LLM line is eating it.
- A new model came out at a third of the price and someone asked "should we switch?"

What they search for: "reduce OpenAI API costs", "cheaper alternative to GPT", "LLM pricing calculator", "Claude vs Gemini price per token", "is prompt caching worth it", "OpenAI batch API savings".

## Where they spend time

- **Hacker News** (Show HN, and threads on every new model's pricing)
- **Reddit:** r/LocalLLaMA, r/OpenAI, r/ClaudeAI, r/SaaS, r/ExperiencedDevs
- **Newsletters:** Latent Space, TLDR AI, Ben's Bites, The Pragmatic Engineer
- **Communities:** the Latent Space Discord, MLOps Community Slack, Indie Hackers
- **X:** AI-engineer lists that follow provider developer-relations accounts and post price-drop news within hours

## First 100 users in 30 days, no paid budget

1. **Week 1: Show HN.** Title it around the honest angle: "Show HN: ModelDiet – tells you if your LLM bill is too high (and when it isn't)". Post the methodology and the "already efficient" result as the hook, because HN rewards tools that don't oversell. Answer every comment within the hour. Target: 1,000+ visitors, 60–80 reports.
2. **Price-change posts.** Every time a provider changes prices, post a short thread with a pre-filled ModelDiet link ("here is what the new Gemini price does to a 100k-chat support bot"). Price news spreads on its own; the link rides on it.
3. **Answer existing threads.** Search Reddit and HN for "API bill" and "too expensive" posts from the last year and reply with a filled-in report link for the workload they described. Useful replies, not ads. 2 a day for 30 days.
4. **20 hand-made reports.** Pick 20 recent YC and Product Hunt launches that obviously run on LLMs, estimate their workload from public info, and DM the founder a share link with "I may be wrong about your volumes, here's the tool to fix it." This doubles as customer discovery.
5. **Make the share link the loop.** Every report has a public URL and an OG image with the savings figure. People post savings screenshots the same way they post benchmark charts.

## A channel only Meterline can use

**Meterline's own gateway and quote flow.** Every team that asks Meterline for a capacity quote, or sends traffic through its routing gateway, already has real volume data. Meterline can send each of them a ModelDiet report built from their actual traffic, with no form at all, and add a ModelDiet link to every invoice ("see what else you could save"). No competitor or blogger has that usage data.

## What good week-1 numbers look like

| Metric | Good week 1 |
| --- | --- |
| Visitors | 1,500 (mostly from the Show HN post) |
| Visitors who get a result | 30% (450 reports) |
| Reports that are shared | 5% (about 20 public links) |
| Reports with over $1,000/month in savings | 10% (about 45) |
| Emails left on those high-savings reports | 15% (about 7) |
| Calls booked with Meterline | 2–3 |

If week 1 brings traffic but almost no high-savings reports, the audience is hobbyists, and the next post should go to SaaS founders, not general AI communities.
