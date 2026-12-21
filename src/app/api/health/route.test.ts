import { describe, expect, it } from "vitest";
import { GET } from "./route";

describe("GET /api/health", () => {
  it("reports the service as up with a valid timestamp", async () => {
    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({ ok: true, service: "modeldiet" });
    expect(Number.isNaN(Date.parse(body.timestamp))).toBe(false);
  });
});
