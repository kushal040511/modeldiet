import "server-only";
import { cache } from "react";
import { analyzeWorkload, type CostReport } from "@/lib/cost/engine";
import { safeEnv } from "@/lib/env";
import { REPORT_ID_PATTERN, reportLinesSchema } from "@/lib/reports/schema";
import { getDatabase } from "@/lib/server/db";

/**
 * Loads a saved report and re-runs the engine on it, using the prices from the day it was saved.
 * Only workload lines are stored with a report; emails and company names live in a separate
 * table and are never read here, so the public page can't show them. Cached per request, so the
 * page and its metadata share one database read.
 */
export const loadReport = cache(async (id: string): Promise<CostReport | null> => {
  if (!REPORT_ID_PATTERN.test(id)) return null;
  const env = safeEnv();
  const db = env && getDatabase(env);
  if (!db) return null;
  const row = await db.findReport(id);
  if (!row) return null;
  const lines = reportLinesSchema.safeParse(row.lines);
  return lines.success ? analyzeWorkload(lines.data, row.asOf) : null;
});
