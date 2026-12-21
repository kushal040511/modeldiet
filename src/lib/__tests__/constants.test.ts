import { describe, expect, it } from "vitest";
import { MAX_DAILY_LLM_SPEND_USD, MAX_INTAKE_CHARS } from "@/lib/constants";

describe("safety limits", () => {
  it("keeps the daily LLM spend ceiling at $5", () => {
    expect(MAX_DAILY_LLM_SPEND_USD).toBe(5);
  });

  it("caps the intake description at 1,200 characters", () => {
    expect(MAX_INTAKE_CHARS).toBe(1200);
  });
});
