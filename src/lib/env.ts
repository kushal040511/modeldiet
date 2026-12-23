import "server-only";
import { z } from "zod";
import { MAX_DAILY_LLM_SPEND_USD } from "@/lib/constants";

type EnvSource = Record<string, string | undefined>;

const envSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.url().default("http://localhost:3000"),

  // Compared as text on purpose: z.coerce.boolean() would turn "false" into true.
  AI_INTAKE_ENABLED: z
    .string()
    .optional()
    .transform((value) => value === "true"),
  GROQ_API_KEY: z.string().optional(),
  GROQ_MODEL: z.string().default("openai/gpt-oss-120b"),
  LLM_DAILY_SPEND_CAP_USD: z.coerce
    .number()
    .positive()
    .max(MAX_DAILY_LLM_SPEND_USD)
    .default(MAX_DAILY_LLM_SPEND_USD),

  SUPABASE_URL: z.url().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),

  EMAIL_PROVIDER: z.enum(["brevo", "resend"]).default("brevo"),
  BREVO_API_KEY: z.string().optional(),
  BREVO_SENDER_EMAIL: z.email().optional(),
  BREVO_SENDER_NAME: z.string().default("ModelDiet"),
  RESEND_API_KEY: z.string().optional(),
  RESEND_FROM_EMAIL: z.email().optional(),
});

export type Env = z.infer<typeof envSchema>;

/** A line like `GROQ_API_KEY=` arrives as "", which should count as "not set". */
function dropEmptyValues(source: EnvSource): EnvSource {
  return Object.fromEntries(
    Object.entries(source).filter(([, value]) => value !== ""),
  );
}

export function parseEnv(source: EnvSource = process.env): Env {
  const result = envSchema.safeParse(dropEmptyValues(source));

  if (!result.success) {
    // Name the bad variables, but never print their values: they may be secrets.
    const names = result.error.issues.map((issue) => issue.path.join("."));
    throw new Error(`Invalid environment variables: ${names.join(", ")}`);
  }

  return result.data;
}

/** The intake needs both the switch and a key. Otherwise the app uses the manual form. */
export function isAiIntakeAvailable(env: Env): boolean {
  return env.AI_INTAKE_ENABLED && env.GROQ_API_KEY !== undefined;
}

/** Like parseEnv, but a misconfigured deployment turns features off instead of crashing the page. */
export function safeEnv(source: EnvSource = process.env): Env | null {
  try {
    return parseEnv(source);
  } catch (error) {
    console.error(String(error));
    return null;
  }
}
