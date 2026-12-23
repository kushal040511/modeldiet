import { z } from "zod";
import { getModel } from "@/lib/pricing/catalog";
import { workloadLineSchema } from "@/lib/workload/schema";
import { MAX_LINES } from "@/lib/workload/draft";

/** Lines must also name a model in the catalog, or the engine can't price them. */
export const reportLinesSchema = z
  .array(workloadLineSchema)
  .min(1)
  .max(MAX_LINES)
  .refine((lines) => lines.every((l) => getModel(l.provider, l.model)), "Unknown model");

export const REPORT_ID_PATTERN = /^[A-Za-z0-9_-]{8,32}$/;

export const SPEND_BANDS = ["under_1k", "1k_10k", "10k_50k", "over_50k"] as const;
export const SPEND_BAND_LABELS: Record<(typeof SPEND_BANDS)[number], string> = {
  under_1k: "Under $1,000 a month",
  "1k_10k": "$1,000 to $10,000 a month",
  "10k_50k": "$10,000 to $50,000 a month",
  over_50k: "Over $50,000 a month",
};

const optionalText = z
  .string()
  .trim()
  .max(100)
  .transform((value) => (value === "" ? null : value))
  .nullable()
  .optional()
  .transform((value) => value ?? null);

export const leadRequestSchema = z.object({
  reportId: z.string().regex(REPORT_ID_PATTERN),
  email: z.email().max(254),
  company: optionalText,
  role: optionalText,
  spendBand: z.enum(SPEND_BANDS).nullable().optional().transform((v) => v ?? null),
  intent: z.enum(["save", "call", "price_alert"]),
  /** Hidden field that people never see. Bots fill it in. */
  website: z.string().max(200).optional(),
});

export type LeadRequest = z.infer<typeof leadRequestSchema>;
