import { randomBytes } from "node:crypto";
import { safeEnv } from "@/lib/env";
import { reportLinesSchema } from "@/lib/reports/schema";
import { clientKey } from "@/lib/server/client-key";
import { getDatabase } from "@/lib/server/db";
import { json, readJson } from "@/lib/server/http";

const REPORTS_PER_HOUR = 20;

export async function POST(request: Request) {
  const env = safeEnv();
  const db = env && getDatabase(env);
  if (!db) return json({ ok: false, message: "Saving reports isn't available right now." }, 503);

  let lines;
  try {
    const body = await readJson(request);
    const parsed = reportLinesSchema.safeParse(typeof body === "object" && body !== null && "lines" in body ? body.lines : null);
    if (!parsed.success) return json({ ok: false, message: "That report isn't valid." }, 400);
    lines = parsed.data;
  } catch {
    return json({ ok: false, message: "That report isn't valid." }, 400);
  }

  try {
    if (!(await db.hitRateLimit(clientKey(request.headers, "reports"), 3_600, REPORTS_PER_HOUR))) {
      return json({ ok: false, message: "Too many reports saved from here. Please try again in an hour." }, 429);
    }
    // 12 random URL-safe characters: about 72 bits, so report links can't be guessed.
    const id = randomBytes(9).toString("base64url");
    const asOf = new Date().toISOString().slice(0, 10);
    await db.insertReport({ id, lines, asOf });
    return json({ ok: true, id, path: `/r/${id}` }, 201);
  } catch (error) {
    console.error(JSON.stringify({ event: "reports.save_failed", error: String(error) }));
    return json({ ok: false, message: "We couldn't save your report. Please try again." }, 500);
  }
}
