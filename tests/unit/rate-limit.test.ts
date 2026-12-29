import { describe, expect, test, beforeEach } from "bun:test";
import { clientIp, rateLimit, resetRateLimits } from "../../src/lib/rate-limit";

describe("rateLimit", () => {
  beforeEach(() => resetRateLimits());

  test("allows up to the limit and then blocks", () => {
    const first = rateLimit("k", 2, 60_000);
    const second = rateLimit("k", 2, 60_000);
    const third = rateLimit("k", 2, 60_000);
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(first.remaining).toBe(1);
    expect(second.remaining).toBe(0);
    expect(third.ok).toBe(false);
    expect(third.retryAfterSec).toBeGreaterThanOrEqual(1);
  });

  test("tracks keys independently", () => {
    rateLimit("a:1", 1, 60_000);
    expect(rateLimit("a:1", 1, 60_000).ok).toBe(false);
    expect(rateLimit("a:2", 1, 60_000).ok).toBe(true);
    expect(rateLimit("b:1", 1, 60_000).ok).toBe(true);
  });

  test("window expiry resets the counter", async () => {
    expect(rateLimit("short", 1, 20).ok).toBe(true);
    expect(rateLimit("short", 1, 20).ok).toBe(false);
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(rateLimit("short", 1, 20).ok).toBe(true);
  });

  test("resetRateLimits clears counters", () => {
    rateLimit("reset", 1, 60_000);
    expect(rateLimit("reset", 1, 60_000).ok).toBe(false);
    resetRateLimits();
    expect(rateLimit("reset", 1, 60_000).ok).toBe(true);
  });
});

describe("clientIp", () => {
  const req = (headers: Record<string, string>) =>
    ({ headers: new Headers(headers) }) as never;

  test("prefers the first x-forwarded-for entry", () => {
    expect(clientIp(req({ "x-forwarded-for": "203.0.113.9, 10.0.0.1" }))).toBe(
      "203.0.113.9",
    );
  });

  test("falls back to x-real-ip then a local marker", () => {
    expect(clientIp(req({ "x-real-ip": "198.51.100.4" }))).toBe("198.51.100.4");
    expect(clientIp(req({}))).toBe("local");
  });
});
