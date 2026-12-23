import type { Env } from "@/lib/env";

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface EmailSender {
  readonly provider: "brevo" | "resend";
  send(message: EmailMessage): Promise<void>;
}

type FetchLike = (url: string, init: RequestInit) => Promise<Response>;

async function expectOk(response: Response, provider: string) {
  if (!response.ok) throw new Error(`${provider} returned ${response.status}`);
}

export function brevoSender(apiKey: string, from: { email: string; name: string }, fetchImpl: FetchLike = fetch): EmailSender {
  return {
    provider: "brevo",
    async send(message) {
      const response = await fetchImpl("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": apiKey, "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          sender: from,
          to: [{ email: message.to }],
          subject: message.subject,
          htmlContent: message.html,
          textContent: message.text,
        }),
        signal: AbortSignal.timeout(10_000),
      });
      await expectOk(response, "Brevo");
    },
  };
}

export function resendSender(apiKey: string, from: string, fetchImpl: FetchLike = fetch): EmailSender {
  return {
    provider: "resend",
    async send(message) {
      const response = await fetchImpl("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from, to: [message.to], subject: message.subject, html: message.html, text: message.text }),
        signal: AbortSignal.timeout(10_000),
      });
      await expectOk(response, "Resend");
    },
  };
}

/** Picks the provider named in EMAIL_PROVIDER. null when it isn't fully configured. */
export function emailSenderFromEnv(env: Env, fetchImpl?: FetchLike): EmailSender | null {
  if (env.EMAIL_PROVIDER === "brevo" && env.BREVO_API_KEY && env.BREVO_SENDER_EMAIL) {
    return brevoSender(env.BREVO_API_KEY, { email: env.BREVO_SENDER_EMAIL, name: env.BREVO_SENDER_NAME }, fetchImpl);
  }
  if (env.EMAIL_PROVIDER === "resend" && env.RESEND_API_KEY && env.RESEND_FROM_EMAIL) {
    return resendSender(env.RESEND_API_KEY, env.RESEND_FROM_EMAIL, fetchImpl);
  }
  return null;
}

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

export function reportEmail(input: { reportUrl: string; headline: string; intent: "save" | "call" | "price_alert" }): Omit<EmailMessage, "to"> {
  const next = {
    save: "You can open it any time, or share the link with your team.",
    call: "Someone from Meterline will email you to find a time for a short call. Reply to this email if you'd rather not.",
    price_alert: "We'll email you if a price change means you could save more on the models you use.",
  }[input.intent];
  const url = escapeHtml(input.reportUrl);
  const headline = escapeHtml(input.headline);
  return {
    subject: `Your ModelDiet report: ${input.headline}`,
    text: `${input.headline}\n\nYour report: ${input.reportUrl}\n\n${next}\n\nModelDiet is a free tool from Meterline, a fictional company created for a take-home assignment.`,
    html: `<div style="font-family:system-ui,sans-serif;max-width:560px;color:#10231c">
<h1 style="font-size:22px">${headline}</h1>
<p><a href="${url}" style="display:inline-block;background:#10231c;color:#fff;padding:12px 18px;text-decoration:none;font-weight:bold">Open your report</a></p>
<p>${escapeHtml(next)}</p>
<p style="font-size:12px;color:#36504a">ModelDiet is a free tool from Meterline, a fictional company created for a take-home assignment.</p>
</div>`,
  };
}
