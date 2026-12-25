# Unit economics

Every number here is a stated assumption (Meterline is fictional). The point is to show which numbers matter and how far they can move before the tool stops paying for itself.

## What one converted customer is worth

| Assumption | Value | Why |
| --- | --- | --- |
| Customer's list-price LLM spend moved to Meterline | $8,000 / month | A team that saw over $1,000/month in savings usually spends $5k–$30k; $8k is the lower-middle of that. |
| Meterline's price | 20% off list → **$6,400 / month revenue** | The flat 20% the brief tells us to assume. |
| Meterline's cost of capacity | 32% off list → $5,440 / month | Assumed volume discount from providers, a little better than what it passes on. |
| **Gross profit** | **$960 / month (15% of revenue)** | $6,400 − $5,440 |
| Contract | 12 months, expected life 24 months | Assumes about half of customers renew once. |

- **ARR per customer:** $6,400 × 12 = **$76,800**
- **Lifetime gross profit (LTV):** $960 × 24 = **$23,040**

Serving a report costs almost nothing: the intake call is about 2,000 input and 600 output tokens on Groq GPT-OSS 120B ($0.33 / $0.71 per 1M), about **$0.001 per AI-assisted report**, and everything else runs in the browser or on free tiers.

## The funnel

| Step | Assumed rate |
| --- | --- |
| Report → savings over $1,000/month | 10% |
| High-savings report → call booked | 15% |
| Call → paying customer | 20% |
| **Report → paying customer** | **0.3% (1 in 333 reports)** |

## Customer acquisition cost by channel

Founder time is valued at $40/hour. There is no paid spend in the first 30 days.

| Channel (from `GTM.md`) | Cost | Reports it brings | Cost per report | Reports per customer | **CAC** |
| --- | --- | --- | --- | --- | --- |
| Show HN + price-change posts | 10 h = $400 | 300 | $1.33 | 333 | **$443** |
| Replying to existing threads | 10 h = $400 | 150 | $2.67 | 333 | **$889** |
| 20 hand-made reports to founders | 10 h = $400 | 20 | $20.00 | 40* | **$800** |
| Meterline quote flow and invoices | ~1 h setup, then automatic | — | ~$0.50 | 100** | **~$50** |
| Later: newsletter sponsorship | $1,500 / placement | 300 | $5.00 | 333 | **$1,665** |

\* Hand-picked companies are more likely to have big bills: assume 50% high-savings and a 25% call rate, so 1 in 40 converts.
\** These teams already asked Meterline about capacity, so assume 1 in 100 converts.

**Payback:** even the most expensive channel ($1,665 CAC) is paid back in under 2 months of gross profit ($960/month). LTV to CAC is 26× to 52× for the free channels and about 14× for paid newsletters.

## Conversion rates needed to be profitable

A channel pays for itself in year one while CAC is below first-year gross profit ($960 × 12 = $11,520).

- At $1.33 per report, report → paying only needs to be **above 1 in 8,660 (0.012%)**.
- At $5 per report (paid newsletter), it needs to be **above 1 in 2,300 (0.043%)**.

My assumed 0.3% is about 25× the free-channel break-even and 7× the paid one, so the model survives being badly wrong on any single rate. The rate it is most sensitive to is **call → paying**: that depends on Meterline's sales, not on the tool.

## What has to be true for $1M ARR in 18 months

$1,000,000 ÷ $76,800 = **13 paying customers** still active at month 18.

Allowing for a 60-day sales cycle and some churn, call it **16 customers closed by month 16**.

| | At my assumed rates | If rates are half as good at every step |
| --- | --- | --- |
| Report → paying | 1 in 333 | 1 in 2,667 |
| Reports needed | ~5,300 | ~42,700 |
| Reports per month (16 months) | ~330 | ~2,700 |
| Visitors per month at 30% completion | ~1,100 | ~9,000 |
| Calls Meterline must take per week | ~1 | ~2 |

So the things that must be true:

1. **The right people show up.** At least 10% of reports must come from teams with $1,000+/month to save. If the traffic is mostly hobbyists, the visitor numbers above are meaningless.
2. **Meterline can close.** One in five calls has to turn into a contract worth about $6,400/month. That is the weakest assumption here and the one I'd test first with real calls.
3. **The share loop works.** To reach ~2,700 reports a month without paid spend, shared report links have to bring in a meaningful share of new visitors (see `METRICS.md`).
4. **Prices stay trustworthy.** One wrong price in a viral screenshot costs more trust than a month of posts earns.
