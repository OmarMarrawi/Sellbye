import { describe, expect, test } from "bun:test";
import {
  createSessionToken,
  getBearerToken,
  hashPassword,
  resolveActor,
  verifyPassword,
  verifySessionToken,
} from "../../src/lib/auth";

describe("passwords", () => {
  test("hash and verify roundtrip", () => {
    const stored = hashPassword("correct horse battery staple");
    expect(stored).toContain(":");
    expect(verifyPassword("correct horse battery staple", stored)).toBe(true);
    expect(verifyPassword("wrong password", stored)).toBe(false);
  });

  test("rejects missing or malformed hashes", () => {
    expect(verifyPassword("x", null)).toBe(false);
    expect(verifyPassword("x", "")).toBe(false);
    expect(verifyPassword("x", "nocolon")).toBe(false);
    expect(verifyPassword("x", "salt:")).toBe(false);
  });

  test("uses a random salt per hash", () => {
    expect(hashPassword("same")).not.toBe(hashPassword("same"));
  });
});

describe("session tokens", () => {
  test("roundtrip returns the user id", () => {
    const token = createSessionToken("user_123");
    expect(token.split(".")).toHaveLength(3);
    expect(verifySessionToken(token)).toBe("user_123");
  });

  test("rejects tampered, malformed, or empty tokens", () => {
    const token = createSessionToken("user_123");
    const [id, exp, sig] = token.split(".");
    expect(verifySessionToken(undefined)).toBeNull();
    expect(verifySessionToken("")).toBeNull();
    expect(verifySessionToken("a.b")).toBeNull();
    expect(verifySessionToken(`${id}.${exp}.${sig}x`)).toBeNull();
    expect(verifySessionToken(`${id}x.${exp}.${sig}`)).toBeNull();
    expect(verifySessionToken(`user_123.notanumber.${sig}`)).toBeNull();
  });

  test("does not verify with a different secret", () => {
    const token = createSessionToken("user_123");
    const previous = process.env.AUTH_SECRET;
    process.env.AUTH_SECRET = "a-completely-different-secret-value";
    // Secret is cached per process; simulate a fresh process by importing a
    // fresh module instance with a cache-busting query.
    return import(`../../src/lib/auth.ts?fresh=${Date.now()}`).then((fresh) => {
      expect(fresh.verifySessionToken(token)).toBeNull();
      expect(fresh.verifySessionToken(fresh.createSessionToken("u1"))).toBe("u1");
      if (previous === undefined) delete process.env.AUTH_SECRET;
      else process.env.AUTH_SECRET = previous;
    });
  });

  test("getBearerToken parses Authorization headers", () => {
    const req = (value?: string) =>
      ({ headers: new Headers(value ? { Authorization: value } : {}) }) as never;
    expect(getBearerToken(req("Bearer abc.def.ghi"))).toBe("abc.def.ghi");
    expect(getBearerToken(req("bearer   token123"))).toBe("token123");
    expect(getBearerToken(req("Basic abc"))).toBeNull();
    expect(getBearerToken(req(undefined))).toBeNull();
  });
});

describe("resolveActor", () => {
  const makeReq = (headers: Record<string, string> = {}) =>
    ({ headers: new Headers(headers), cookies: { get: () => undefined } }) as never;

  test("returns the session user when no id is claimed", () => {
    const token = createSessionToken("u1");
    const res = resolveActor(makeReq({ Authorization: `Bearer ${token}` }));
    expect(res).toEqual({ ok: true, userId: "u1" });
  });

  test("rejects claiming another id while holding a session", () => {
    const token = createSessionToken("u1");
    const res = resolveActor(
      makeReq({ Authorization: `Bearer ${token}` }),
      "someone-else",
    );
    expect(res).toEqual({ ok: false, status: 403, error: "forbidden" });
  });

  test("falls back to the claimed id without a session (legacy guests)", () => {
    expect(resolveActor(makeReq(), "guest-1")).toEqual({ ok: true, userId: "guest-1" });
  });

  test("requires a claimed id when there is no session", () => {
    expect(resolveActor(makeReq())).toEqual({
      ok: false,
      status: 401,
      error: "not_authenticated",
    });
    expect(resolveActor(makeReq({ Authorization: "Bearer invalid" }), "")).toEqual({
      ok: false,
      status: 401,
      error: "not_authenticated",
    });
  });
});
