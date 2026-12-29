/**
 * Lightweight session auth for Sellbye (no external dependency).
 *
 * - Passwords: scrypt with random salt, stored as "salt:hash".
 * - Sessions: HMAC-signed stateless token ("userId.expiry.signature"), 30 day
 *   TTL. Web clients receive it as an httpOnly cookie; native clients receive
 *   it in the JSON body and send it as `Authorization: Bearer <token>`.
 */
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import type { NextRequest } from "next/server";

export const SESSION_COOKIE = "sellbye_session";
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const DEV_FALLBACK_SECRET = "sellbye-local-dev-secret-change-in-production";
const MIN_SECRET_LENGTH = 16;

let cachedSecret: string | null = null;

/**
 * Resolve the signing secret lazily so tests and builds do not depend on the
 * environment at import time. Production never falls back to the known dev
 * secret: without a proper AUTH_SECRET it uses an ephemeral random secret and
 * warns (sessions then reset on restart).
 */
function getSecret(): string {
  if (cachedSecret) return cachedSecret;
  const configured = process.env.AUTH_SECRET?.trim();
  if (configured && configured.length >= MIN_SECRET_LENGTH) {
    cachedSecret = configured;
    return cachedSecret;
  }
  if (process.env.NODE_ENV === "production") {
    console.warn(
      configured
        ? `[auth] AUTH_SECRET is shorter than ${MIN_SECRET_LENGTH} characters; using an ephemeral secret for this process.`
        : "[auth] AUTH_SECRET is not set; using an ephemeral secret. Sessions will be invalidated on restart.",
    );
    cachedSecret = randomBytes(32).toString("hex");
    return cachedSecret;
  }
  cachedSecret = configured || DEV_FALLBACK_SECRET;
  return cachedSecret;
}

/* ------------------------------ passwords ------------------------------- */

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string | null): boolean {
  if (!stored) return false;
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, "hex");
  const actual = scryptSync(password, salt, 64);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/* ------------------------------- sessions -------------------------------- */

function sign(payload: string): string {
  return createHmac("sha256", getSecret()).update(payload).digest("base64url");
}

export function createSessionToken(userId: string): string {
  const payload = `${userId}.${Date.now() + SESSION_TTL_MS}`;
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token: string | undefined | null): string | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [userId, expiry, signature] = parts;
  if (!userId || !/^\d+$/.test(expiry)) return null;
  const payload = `${userId}.${expiry}`;
  const expected = sign(payload);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const expiryMs = Number(expiry);
  if (!Number.isFinite(expiryMs) || Date.now() > expiryMs) return null;
  return userId;
}

/** Extract the raw token from an `Authorization: Bearer <token>` header. */
export function getBearerToken(req: NextRequest): string | null {
  const header = req.headers.get("authorization");
  if (!header) return null;
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match?.[1]?.trim() || null;
}

/**
 * Authenticated user id from either the Bearer token (native app) or the
 * session cookie (web). Null when the request carries no valid session.
 */
export function getSessionUserId(req: NextRequest): string | null {
  const bearer = verifySessionToken(getBearerToken(req));
  if (bearer) return bearer;
  return verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value);
}

export type ActorResult =
  | { ok: true; userId: string }
  | { ok: false; status: number; error: string };

/**
 * Resolve the acting user for user-scoped requests.
 *
 * A valid session (Bearer token or cookie) always wins, and claiming another
 * id in the body/query is rejected with 403. Requests without a session fall
 * back to the claimed id so legacy web guests (no cookie, random cuid stored
 * in localStorage) keep working.
 */
export function resolveActor(req: NextRequest, claimedId?: string | null): ActorResult {
  const sessionId = getSessionUserId(req);
  const claimed = claimedId?.trim() || null;
  if (sessionId) {
    if (claimed && claimed !== sessionId) {
      return { ok: false, status: 403, error: "forbidden" };
    }
    return { ok: true, userId: sessionId };
  }
  if (!claimed) {
    return { ok: false, status: 401, error: "not_authenticated" };
  }
  return { ok: true, userId: claimed };
}

/** Cookie attributes used for both setting and clearing the session. */
export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true as const,
  sameSite: "lax" as const,
  path: "/",
  secure: false,
};

/**
 * Cookie attributes for this request: `Secure` is enabled whenever the
 * request arrived over HTTPS (directly or via a TLS-terminating proxy), so
 * plain-HTTP local runs keep working while public deployments stay secure.
 */
export function sessionCookieOptions(req: NextRequest) {
  const forwarded = req.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim()
    .toLowerCase();
  const https = forwarded ? forwarded === "https" : req.nextUrl.protocol === "https:";
  return { ...SESSION_COOKIE_OPTIONS, secure: https };
}
