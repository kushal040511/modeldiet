import { reportEmail, emailSenderFromEnv } from "@/lib/email/send";
import { safeEnv } from "@/lib/env";
import { formatMoney } from "@/lib/format";
import { loadReport } from "@/lib/reports/load";
import { leadRequestSchema } from "@/lib/reports/schema";
import { clientKey } from "@/lib/server/client-key";
import { getDatabase } from "@/lib/server/db";
import { json, readJson } from "@/lib/server/http";

const LEADS_PER_HOUR = 5;

export async function POST(request: Request) {
  const env = safeEnv();
  const db = env && getDatabase(env);
  if (!env || !db) return json({ ok: false, message: "Saving isn't available right now." }, 503);

  let lead;
  try {
    const parsed = leadRequestSchema.safeParse(await readJson(request, 4_000));
    if (!parsed.success) return json({ ok: false, message: "Please check your email address." }, 400);
    lead = parsed.data;
  } catch {
    return json({ ok: false, message: "Please check your email address." }, 400);
  }

  // A filled-in hidden field means a bot. Pretend it worked so it learns nothing.
  if (lead.website) return json({ ok: true, emailSent: true });

  try {
    if (!(await db.hitRateLimit(clientKey(request.headers, "leads"), 3_600, LEADS_PER_HOUR))) {
      return json({ ok: false, message: "Too many sign-ups from here. Please try again in an hour." }, 429);
    }
    const report = await loadReport(lead.reportId);
    if (!report) return json({ ok: false, message: "We couldn't find that report." }, 404);

    await db.insertLead({
      reportId: lead.reportId,
      email: lead.email,
      company: lead.company,
      role: lead.role,
      spendBand: lead.spendBand,
      intent: lead.intent,
    });

    const sender = emailSenderFromEnv(env);
    let emailSent = false;
    if (sender) {
      const reportUrl = new URL(`/r/${lead.reportId}`, request.url).toString();
      const headline = report.isMinimalSavings
        ? "Your LLM spend is already efficient"
        : `You could save ${formatMoney(report.monthlySavings)} a month`;
      try {
        await sender.send({ to: lead.email, ...reportEmail({ reportUrl, headline, intent: lead.intent }) });
        emailSent = true;
      } catch (error) {
        // The lead is saved either way; the page shows the link so nothing is lost.
        console.error(JSON.stringify({ event: "leads.email_failed", provider: sender.provider, error: String(error) }));
      }
    }
    return json({ ok: true, emailSent }, 201);
  } catch (error) {
    console.error(JSON.stringify({ event: "leads.save_failed", error: String(error) }));
    return json({ ok: false, message: "We couldn't save that. Please try again." }, 500);
  }
}
