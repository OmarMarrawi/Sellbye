import { NextResponse, type NextRequest } from "next/server";
import { clientIp, rateLimit, rateLimitDisabled } from "@/lib/rate-limit";

/**
 * Apply a per-IP rate limit for a route bucket. Returns a 429 response when
 * the caller exceeded the limit, or null when the request may proceed.
 */
export function enforceRateLimit(
  req: NextRequest,
  bucket: string,
  limit: number,
  windowMs: number,
  scope = "",
): NextResponse | null {
  if (rateLimitDisabled()) return null;
  const key = `${bucket}:${clientIp(req)}${scope ? `:${scope}` : ""}`;
  const result = rateLimit(key, limit, windowMs);
  if (result.ok) return null;
  return NextResponse.json(
    { error: "rate_limited" },
    {
      status: 429,
      headers: { "Retry-After": String(result.retryAfterSec) },
    },
  );
}
