import { describe, expect, it, vi } from "vitest";
import { brevoSender, emailSenderFromEnv, reportEmail, resendSender } from "@/lib/email/send";
import { parseEnv } from "@/lib/env";

const message = { to: "a@example.com", subject: "Hi", html: "<p>Hi</p>", text: "Hi" };
const ok = () => vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () => new Response("{}", { status: 201 }));

describe("email senders", () => {
  it("sends through Brevo's transactional API", async () => {
    const fetchImpl = ok();
    await brevoSender("key", { email: "me@example.com", name: "ModelDiet" }, fetchImpl).send(message);
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe("https://api.brevo.com/v3/smtp/email");
    expect(new Headers(init.headers).get("api-key")).toBe("key");
    expect(JSON.parse(String(init.body))).toMatchObject({ to: [{ email: "a@example.com" }], sender: { email: "me@example.com" } });
  });

  it("sends through Resend's API", async () => {
    const fetchImpl = ok();
    await resendSender("key", "me@example.com", fetchImpl).send(message);
    expect(fetchImpl.mock.calls[0][0]).toBe("https://api.resend.com/emails");
  });

  it("throws when the provider refuses, so the caller can report it", async () => {
    const failing = vi.fn(async () => new Response("no", { status: 401 }));
    await expect(brevoSender("bad", { email: "me@example.com", name: "x" }, failing).send(message)).rejects.toThrow("401");
  });

  it("is off until the chosen provider is fully configured", () => {
    expect(emailSenderFromEnv(parseEnv({ BREVO_API_KEY: "key" }))).toBeNull();
    expect(emailSenderFromEnv(parseEnv({ BREVO_API_KEY: "key", BREVO_SENDER_EMAIL: "me@example.com" }))?.provider).toBe("brevo");
    expect(emailSenderFromEnv(parseEnv({ EMAIL_PROVIDER: "resend", RESEND_API_KEY: "k", RESEND_FROM_EMAIL: "me@example.com" }))?.provider).toBe("resend");
  });
});

describe("reportEmail", () => {
  it("links to the report and escapes anything that could be HTML", () => {
    const email = reportEmail({ reportUrl: "https://x.test/r/abc?a=1&b=2", headline: "Save <b>$5</b>", intent: "save" });
    expect(email.html).toContain("https://x.test/r/abc?a=1&amp;b=2");
    expect(email.html).not.toContain("<b>$5</b>");
    expect(email.text).toContain("https://x.test/r/abc?a=1&b=2");
  });
});
