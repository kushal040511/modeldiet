import { describe, expect, it } from "vitest";
import { isAiIntakeAvailable, parseEnv } from "@/lib/env";

describe("parseEnv", () => {
  it("works with nothing set, so a fresh clone can build", () => {
    const env = parseEnv({});

    expect(env.AI_INTAKE_ENABLED).toBe(false);
    expect(env.EMAIL_PROVIDER).toBe("brevo");
    expect(env.LLM_DAILY_SPEND_CAP_USD).toBe(5);
  });

  it.each([
    ["true", true],
    ["false", false],
    ["TRUE", false],
    ["1", false],
    [undefined, false],
  ])("reads AI_INTAKE_ENABLED=%s as %s", (value, expected) => {
    expect(parseEnv({ AI_INTAKE_ENABLED: value }).AI_INTAKE_ENABLED).toBe(expected);
  });

  it("treats an empty value as not set", () => {
    const env = parseEnv({ GROQ_API_KEY: "", LLM_DAILY_SPEND_CAP_USD: "" });

    expect(env.GROQ_API_KEY).toBeUndefined();
    expect(env.LLM_DAILY_SPEND_CAP_USD).toBe(5);
  });

  it("lets config lower the spend cap but not raise it", () => {
    expect(parseEnv({ LLM_DAILY_SPEND_CAP_USD: "2" }).LLM_DAILY_SPEND_CAP_USD).toBe(2);
    expect(() => parseEnv({ LLM_DAILY_SPEND_CAP_USD: "50" })).toThrow(
      "LLM_DAILY_SPEND_CAP_USD",
    );
  });

  it("names a bad variable without printing its value", () => {
    expect(() => parseEnv({ SUPABASE_URL: "secret-value" })).toThrow(
      /^Invalid environment variables: SUPABASE_URL$/,
    );
  });
});

describe("isAiIntakeAvailable", () => {
  it("needs both the switch and a key", () => {
    const on = { AI_INTAKE_ENABLED: "true" };
    const key = { GROQ_API_KEY: "test-key" };

    expect(isAiIntakeAvailable(parseEnv({ ...on, ...key }))).toBe(true);
    expect(isAiIntakeAvailable(parseEnv(on))).toBe(false);
    expect(isAiIntakeAvailable(parseEnv(key))).toBe(false);
  });
});
