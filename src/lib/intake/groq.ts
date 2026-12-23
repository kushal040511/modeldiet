import { INTAKE_JSON_SCHEMA } from "@/lib/intake/schema";
import { INTAKE_SYSTEM_PROMPT } from "@/lib/intake/prompt";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

/** Caps the reply, including the model's hidden reasoning, so the cost of one call has a known maximum. */
export const MAX_COMPLETION_TOKENS = 3000;
export const INTAKE_TIMEOUT_MS = 15_000;

export interface GroqResult {
  content: string;
  inputTokens: number;
  outputTokens: number;
}

export type FetchLike = (url: string, init: RequestInit) => Promise<Response>;

export class IntakeCallError extends Error {
  constructor(public readonly kind: "timeout" | "http" | "empty", detail: string) {
    super(detail);
    this.name = "IntakeCallError";
  }
}

export async function callGroq(
  description: string,
  options: { apiKey: string; model: string; fetchImpl?: FetchLike; timeoutMs?: number },
): Promise<GroqResult> {
  const fetchImpl = options.fetchImpl ?? fetch;
  let response: Response;
  try {
    response = await fetchImpl(GROQ_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${options.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: options.model,
        temperature: 0,
        max_completion_tokens: MAX_COMPLETION_TOKENS,
        messages: [
          { role: "system", content: INTAKE_SYSTEM_PROMPT },
          { role: "user", content: `Description:\n${description}` },
        ],
        response_format: {
          type: "json_schema",
          json_schema: { name: "workload_lines", strict: true, schema: INTAKE_JSON_SCHEMA },
        },
      }),
      signal: AbortSignal.timeout(options.timeoutMs ?? INTAKE_TIMEOUT_MS),
    });
  } catch (error) {
    const name = error instanceof Error ? error.name : "";
    throw new IntakeCallError(name === "TimeoutError" || name === "AbortError" ? "timeout" : "http", String(error));
  }

  if (!response.ok) throw new IntakeCallError("http", `Groq returned ${response.status}`);
  const body = (await response.json()) as {
    choices?: { message?: { content?: string | null }; finish_reason?: string }[];
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };
  const choice = body.choices?.[0];
  const content = choice?.message?.content;
  if (!content || choice?.finish_reason === "length") throw new IntakeCallError("empty", "No usable content");
  return {
    content,
    inputTokens: body.usage?.prompt_tokens ?? 0,
    outputTokens: body.usage?.completion_tokens ?? MAX_COMPLETION_TOKENS,
  };
}
