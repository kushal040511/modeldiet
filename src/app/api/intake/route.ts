import { safeEnv } from "@/lib/env";
import { runIntake, type IntakeFailure } from "@/lib/intake/run";
import { clientKey } from "@/lib/server/client-key";
import { getDatabase } from "@/lib/server/db";
import { json, readJson } from "@/lib/server/http";

const STATUS: Record<IntakeFailure, number> = {
  disabled: 503,
  too_long: 413,
  empty: 400,
  rate_limited: 429,
  cap_reached: 503,
  failed: 502,
};

export async function POST(request: Request) {
  const env = safeEnv();
  let description = "";
  try {
    const body = await readJson(request, 8_000);
    if (typeof body === "object" && body !== null && "description" in body && typeof body.description === "string") {
      description = body.description;
    }
  } catch {
    return json({ ok: false, reason: "empty", message: "Send a description as JSON." }, 400);
  }

  const result = await runIntake(description, {
    enabled: env?.AI_INTAKE_ENABLED ?? false,
    apiKey: env?.GROQ_API_KEY,
    model: env?.GROQ_MODEL ?? "openai/gpt-oss-120b",
    dailyCapUsd: env?.LLM_DAILY_SPEND_CAP_USD ?? 0,
    visitorKey: clientKey(request.headers, "intake"),
    db: env ? getDatabase(env) : null,
    // Logs carry event names and error kinds only, never the user's description.
    log: (event, detail) => console.info(JSON.stringify({ event, ...detail })),
  });
  return json(result, result.ok ? 200 : STATUS[result.reason]);
}
