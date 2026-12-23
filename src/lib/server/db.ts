import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Env } from "@/lib/env";

/**
 * The few database operations the app needs. Route handlers depend on this interface rather than
 * on Supabase directly, so tests can pass an in-memory version.
 */
export interface Database {
  hitRateLimit(key: string, windowSeconds: number, max: number): Promise<boolean>;
  reserveLlmSpend(amountUsd: number, capUsd: number): Promise<boolean>;
  releaseLlmSpend(amountUsd: number): Promise<void>;
  insertReport(report: { id: string; lines: unknown; asOf: string }): Promise<void>;
  findReport(id: string): Promise<{ lines: unknown; asOf: string } | null>;
  insertLead(lead: {
    reportId: string;
    email: string;
    company: string | null;
    role: string | null;
    spendBand: string | null;
    intent: "save" | "call" | "price_alert";
  }): Promise<void>;
}

function check<T>(result: { data: T; error: { message: string } | null }, what: string): T {
  if (result.error) throw new Error(`${what} failed: ${result.error.message}`);
  return result.data;
}

export function supabaseDatabase(client: SupabaseClient): Database {
  return {
    async hitRateLimit(key, windowSeconds, max) {
      const result = await client.rpc("hit_rate_limit", { p_key: key, p_window_seconds: windowSeconds, p_max: max });
      return check(result, "Rate limit") === true;
    },
    async reserveLlmSpend(amountUsd, capUsd) {
      const result = await client.rpc("reserve_llm_spend", { p_amount: amountUsd, p_cap: capUsd });
      return check(result, "Spend reservation") === true;
    },
    async releaseLlmSpend(amountUsd) {
      check(await client.rpc("release_llm_spend", { p_amount: amountUsd }), "Spend release");
    },
    async insertReport({ id, lines, asOf }) {
      check(await client.from("reports").insert({ id, lines, as_of: asOf }), "Saving report");
    },
    async findReport(id) {
      const result = await client.from("reports").select("lines, as_of").eq("id", id).maybeSingle();
      const row = check(result, "Loading report");
      return row ? { lines: row.lines, asOf: String(row.as_of) } : null;
    },
    async insertLead(lead) {
      const row = {
        report_id: lead.reportId,
        email: lead.email,
        company: lead.company,
        role: lead.role,
        spend_band: lead.spendBand,
        intent: lead.intent,
      };
      check(await client.from("leads").insert(row), "Saving lead");
    },
  };
}

let cached: Database | null | undefined;

/** null when Supabase isn't configured. Features that need it then switch themselves off. */
export function getDatabase(env: Env): Database | null {
  if (cached !== undefined) return cached;
  cached =
    env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY
      ? supabaseDatabase(
          createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
            auth: { persistSession: false, autoRefreshToken: false },
          }),
        )
      : null;
  return cached;
}
