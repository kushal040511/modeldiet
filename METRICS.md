# Metrics

ModelDiet is a lead-generation tool that a team uses a few times a year: when the bill jumps, when a new model ships, or before a budget review. Daily active users would reward the wrong thing. What matters is whether the right teams find out how much they're overspending, and whether that turns into conversations for Meterline.

## North Star: qualified reports per week

**A qualified report is a completed report showing more than $1,000 a month in savings, where the visitor then saved it, shared it or left an email.**

Why this one:

- It measures value delivered to the user (they found real money and cared enough to keep the result) and value to Meterline (a team big enough to sell to) in one number.
- It ignores traffic that can't become a customer, like hobbyists with a $20 bill, so a viral post full of the wrong audience doesn't look like success.
- It moves weekly, so it can guide decisions, unlike closed contracts, which lag by months.

## Three input metrics

1. **Report completion rate:** visitors who reach a result ÷ visitors. Measures whether the form and the plain-English box are easy enough. Target: 30%.
2. **High-savings share:** reports over $1,000/month ÷ all reports. Measures whether distribution reaches the right audience. Target: 10%.
3. **Share-link arrivals:** new visitors arriving from a shared report URL ÷ all new visitors. Measures whether the growth loop works. Target: 15% by month 3.

## What I'd instrument first

1. **The funnel, as server-side events with no personal data:** page view → first result → report saved or shared → email left → call booked. Each event carries the report's savings band and the traffic source (UTM tag or shared-report referrer).
2. **Intake outcomes:** success, schema failure, timeout, rate limit, spend cap. If the AI box fails often, completion drops and nobody sees why.
3. **Which fields users change after the AI fills them in.** If most people correct the token counts, the prompt's assumptions are wrong.

## What would make me change direction

- **High-savings share below 3% after 4 weeks and 1,000+ reports:** the audience is wrong. Stop posting in general AI communities and go direct to SaaS founders and engineering leads.
- **Completion above 30% but fewer than 1 in 20 high-savings visitors leave an email:** the tool is useful but the Meterline offer isn't. Change the offer (for example, a free gateway trial) before buying more traffic.
- **Fewer than 1 in 10 booked calls turn into a contract:** the tool is generating the wrong kind of lead, and the $1M ARR plan in `UNIT_ECONOMICS.md` doesn't work at any traffic level.
