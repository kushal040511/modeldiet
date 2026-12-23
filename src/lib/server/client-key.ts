import "server-only";
import { createHash } from "node:crypto";

/**
 * A stable key for rate limiting one visitor. Vercel puts the visitor's IP first in
 * x-forwarded-for. The IP is hashed so raw addresses are never stored.
 */
export function clientKey(headers: Headers, scope: string): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || headers.get("x-real-ip") || "unknown";
  const hash = createHash("sha256").update(ip).digest("hex").slice(0, 32);
  return `${scope}:${hash}`;
}
