import { describe, expect, it } from "vitest";
import { leadRequestSchema, reportLinesSchema } from "@/lib/reports/schema";
import { PRESETS, draftToLine } from "@/lib/workload/draft";

const presetLine = () => {
  const result = draftToLine(PRESETS[0].lines[0]);
  if (!result.ok) throw new Error("preset invalid");
  return result.line;
};

describe("reportLinesSchema", () => {
  it("accepts valid lines and rejects unknown models or empty reports", () => {
    expect(reportLinesSchema.safeParse([presetLine()]).success).toBe(true);
    expect(reportLinesSchema.safeParse([{ ...presetLine(), model: "gpt-unknown" }]).success).toBe(false);
    expect(reportLinesSchema.safeParse([]).success).toBe(false);
  });
});

describe("leadRequestSchema", () => {
  const base = { reportId: "abcDEF123_-x", email: "dev@example.com", intent: "save" };

  it("treats blank optional fields as missing", () => {
    expect(leadRequestSchema.parse({ ...base, company: "  ", role: "" })).toMatchObject({ company: null, role: null, spendBand: null });
  });

  it("rejects a bad email, report id or intent", () => {
    expect(leadRequestSchema.safeParse({ ...base, email: "not-an-email" }).success).toBe(false);
    expect(leadRequestSchema.safeParse({ ...base, reportId: "../../etc" }).success).toBe(false);
    expect(leadRequestSchema.safeParse({ ...base, intent: "spam" }).success).toBe(false);
  });
});
