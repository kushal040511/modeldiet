import { describe, expect, it } from "vitest";
import { clientKey } from "@/lib/server/client-key";

describe("clientKey", () => {
  it("uses the first forwarded IP and never stores it raw", () => {
    const key = clientKey(new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }), "intake");
    expect(key).toMatch(/^intake:[0-9a-f]{32}$/);
    expect(key).not.toContain("203.0.113.7");
    expect(key).toBe(clientKey(new Headers({ "x-forwarded-for": "203.0.113.7" }), "intake"));
  });

  it("keeps scopes and visitors apart", () => {
    const a = new Headers({ "x-forwarded-for": "203.0.113.7" });
    const b = new Headers({ "x-forwarded-for": "198.51.100.2" });
    expect(clientKey(a, "intake")).not.toBe(clientKey(a, "leads"));
    expect(clientKey(a, "intake")).not.toBe(clientKey(b, "intake"));
  });
});
