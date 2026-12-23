import { describe, expect, it, vi } from "vitest";
import { MAX_INTAKE_CHARS } from "@/lib/constants";
import { runIntake, worstCaseCostUsd, type IntakeDeps } from "@/lib/intake/run";

const validOutput = {
  lines: [{
    provider: "openai", model: "gpt-6.2-sol", requestsPerMonth: 40000, avgInputTokens: 2000,
    avgOutputTokens: 300, taskType: "chat", qualityRequirement: "good_enough",
    repeatedPrefixShare: 0.8, batchableShare: 0, inferred: [],
  }],
};

const groqReply = (content: string, finish = "stop") =>
  new Response(JSON.stringify({
    choices: [{ message: { content }, finish_reason: finish }],
    usage: { prompt_tokens: 1500, completion_tokens: 400 },
  }), { status: 200 });

type Db = NonNullable<IntakeDeps["db"]>;

function fakeDb(options: { rateOk?: boolean; capOk?: boolean } = {}) {
  return {
    hitRateLimit: vi.fn<Db["hitRateLimit"]>(async () => options.rateOk ?? true),
    reserveLlmSpend: vi.fn<Db["reserveLlmSpend"]>(async () => options.capOk ?? true),
    releaseLlmSpend: vi.fn<Db["releaseLlmSpend"]>(async () => {}),
  };
}

function deps(overrides: Partial<IntakeDeps> = {}): IntakeDeps {
  return {
    enabled: true,
    apiKey: "test-key",
    model: "openai/gpt-oss-120b",
    dailyCapUsd: 5,
    visitorKey: "intake:abc",
    db: fakeDb(),
    fetchImpl: vi.fn(async () => groqReply(JSON.stringify(validOutput))),
    ...overrides,
  };
}

describe("runIntake", () => {
  it("returns reviewed drafts when everything works", async () => {
    const result = await runIntake("Support bot, 40k chats a month on GPT-6.2 Sol", deps());
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.lines[0].draft.model).toBe("gpt-6.2-sol");
  });

  it("falls back without calling the LLM when the switch is off, the key is missing, or there's no database", async () => {
    for (const change of [{ enabled: false }, { apiKey: undefined }, { db: null }]) {
      const fetchImpl = vi.fn();
      const result = await runIntake("anything", deps({ ...change, fetchImpl }));
      expect(result).toMatchObject({ ok: false, reason: "disabled" });
      expect(fetchImpl).not.toHaveBeenCalled();
    }
  });

  it("rejects empty and over-long descriptions before spending anything", async () => {
    const db = fakeDb();
    expect(await runIntake("   ", deps({ db }))).toMatchObject({ reason: "empty" });
    expect(await runIntake("x".repeat(MAX_INTAKE_CHARS + 1), deps({ db }))).toMatchObject({ reason: "too_long" });
    expect(db.reserveLlmSpend).not.toHaveBeenCalled();
  });

  it("stops at the rate limit without reserving spend", async () => {
    const db = fakeDb({ rateOk: false });
    const fetchImpl = vi.fn();
    expect(await runIntake("a support bot", deps({ db, fetchImpl }))).toMatchObject({ reason: "rate_limited" });
    expect(db.reserveLlmSpend).not.toHaveBeenCalled();
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("stops at the daily spend cap without calling the LLM", async () => {
    const fetchImpl = vi.fn();
    const result = await runIntake("a support bot", deps({ db: fakeDb({ capOk: false }), fetchImpl }));
    expect(result).toMatchObject({ ok: false, reason: "cap_reached" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("reserves the worst case against the cap, then hands back what wasn't used", async () => {
    const db = fakeDb();
    await runIntake("a support bot", deps({ db }));
    const reserved = db.reserveLlmSpend.mock.calls[0][0];
    expect(reserved).toBeCloseTo(worstCaseCostUsd("a support bot", "openai/gpt-oss-120b"));
    expect(db.reserveLlmSpend.mock.calls[0][1]).toBe(5);
    expect(db.releaseLlmSpend).toHaveBeenCalledOnce();
    expect(db.releaseLlmSpend.mock.calls[0][0]).toBeLessThan(reserved);
  });

  it.each([
    ["the model replies with text instead of JSON", async () => groqReply("Here you go!")],
    ["the JSON breaks the schema", async () => groqReply(JSON.stringify({ lines: [{ provider: "openai" }] }))],
    ["the reply is cut off", async () => groqReply(JSON.stringify(validOutput), "length")],
    ["Groq returns an error", async () => new Response("overloaded", { status: 503 })],
    ["the call times out", async () => { throw Object.assign(new Error("timed out"), { name: "TimeoutError" }); }],
  ])("falls back to the form when %s", async (_name, reply) => {
    const result = await runIntake("a support bot", deps({ fetchImpl: vi.fn(reply) }));
    expect(result).toMatchObject({ ok: false, reason: "failed" });
    if (!result.ok) expect(result.message).toContain("form");
  });

  it("keeps a single worst-case call far below the daily cap", () => {
    expect(worstCaseCostUsd("x".repeat(MAX_INTAKE_CHARS), "openai/gpt-oss-120b")).toBeLessThan(0.01);
  });
});
