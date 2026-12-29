import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { z } from "zod";
import {
  createSessionToken,
  getSessionUserId,
  hashPassword,
  verifyPassword,
} from "@/lib/auth";
import { enforceRateLimit } from "@/lib/http";
import { ACTIVE_COUNTRY_NAMES } from "@/lib/cities";
import type { UserDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

const ADJECTIVES = [
  "Swift", "Sunny", "Clever", "Bold", "Kind", "Lucky", "Bright", "Nimble",
  "Cosmo", "Mellow", "Zesty", "Noble",
];
const NOUNS = [
  "Otter", "Fox", "Falcon", "Panda", "Lynx", "Heron", "Badger", "Wolf",
  "Dolphin", "Tiger", "Koala", "Raven",
];

function randomName(): string {
  const a = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const n = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  return `${a} ${n} ${Math.floor(Math.random() * 90) + 10}`;
}

type DbUser = {
  id: string;
  name: string;
  email: string | null;
  city: string;
  country: string;
  language: string;
  isDemoSeller: boolean;
  createdAt: Date;
};

function serialize(user: DbUser): UserDTO {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    city: user.city,
    country: user.country,
    language: user.language,
    isDemoSeller: user.isDemoSeller,
    createdAt: user.createdAt.toISOString(),
  };
}

/**
 * Return the currently signed-in user (Bearer token or session cookie) plus a
 * refreshed token, or 401. Guests bootstrap a demo identity via POST instead.
 */
export async function GET(req: NextRequest) {
  const limited = enforceRateLimit(req, "me-read", 240, 60_000);
  if (limited) return limited;
  const userId = getSessionUserId(req);
  if (!userId) {
    return NextResponse.json({ error: "not_authenticated" }, { status: 401 });
  }
  try {
    const user = await db.user.findUnique({ where: { id: userId } });
    if (!user) {
      return NextResponse.json({ error: "not_authenticated" }, { status: 401 });
    }
    return NextResponse.json({
      user: serialize(user),
      token: createSessionToken(user.id),
    });
  } catch (error) {
    console.error("GET /api/me failed", error);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}

const PostSchema = z.object({
  id: z.string().min(1).optional(),
  name: z.string().min(1).max(60).optional(),
  city: z.string().max(80).optional(),
  country: z.string().max(80).optional(),
});

/**
 * Bootstrap a lightweight demo identity (guests, no passwords).
 *
 * - With `id`: returns that identity (and a token) when it exists. Claiming
 *   another id while holding a valid session is rejected.
 * - Without `id`: always creates a NEW guest identity, even if the caller
 *   currently holds a session ("new demo identity" in the apps).
 */
export async function POST(req: NextRequest) {
  const limited = enforceRateLimit(req, "me-create", 60, 10 * 60_000);
  if (limited) return limited;
  try {
    const body = PostSchema.safeParse(await req.json().catch(() => ({})));
    const input = body.success ? body.data : {};
    if (
      input.country &&
      !(ACTIVE_COUNTRY_NAMES as readonly string[]).includes(input.country)
    ) {
      return NextResponse.json({ error: "unsupported_country" }, { status: 400 });
    }

    const sessionUserId = getSessionUserId(req);

    if (input.id) {
      if (sessionUserId && sessionUserId !== input.id) {
        return NextResponse.json({ error: "forbidden" }, { status: 403 });
      }
      const existing = await db.user.findUnique({ where: { id: input.id } });
      if (existing) {
        return NextResponse.json({
          user: serialize(existing),
          token: createSessionToken(existing.id),
        });
      }
    }

    /* Die Profilsprache neu angelegter Demo-Identitaeten ist Deutsch. Sie
       darf nicht auf dem alten Schema-Default "en" stehen, sonst gewinnt sie
       in der App gegen die Browsersprache. */
    const user = await db.user.create({
      data: {
        name: input.name ?? randomName(),
        city: input.city ?? "",
        country: input.country ?? "",
        language: "de",
      },
    });
    return NextResponse.json(
      { user: serialize(user), token: createSessionToken(user.id) },
      { status: 201 },
    );
  } catch (error) {
    console.error("POST /api/me failed", error);
    return NextResponse.json({ error: "Could not create user" }, { status: 500 });
  }
}

const PatchSchema = z.object({
  // Only used for guest identities; signed-in users always edit themselves.
  id: z.string().min(1).optional(),
  name: z.string().trim().min(2).max(60).optional(),
  city: z.string().max(80).optional(),
  country: z.string().max(80).optional(),
  language: z.enum(["ar", "de", "en"]).optional(),
  currentPassword: z.string().max(72).optional(),
  newPassword: z.string().min(8).max(72).optional(),
});

/**
 * Update the current user. Signed-in users are identified by their session
 * (Bearer token or cookie, body id is ignored); guests edit their demo
 * identity via body id.
 */
export async function PATCH(req: NextRequest) {
  const limited = enforceRateLimit(req, "me-update", 120, 10 * 60_000);
  if (limited) return limited;
  try {
    const parsed = PatchSchema.safeParse(await req.json());
    if (!parsed.success) {
      const first = parsed.error.issues[0]?.message ?? "Invalid payload";
      return NextResponse.json({ error: first }, { status: 400 });
    }
    const { id, name, city, country, language, currentPassword, newPassword } =
      parsed.data;
    if (
      country !== undefined &&
      country !== "" &&
      !(ACTIVE_COUNTRY_NAMES as readonly string[]).includes(country)
    ) {
      return NextResponse.json({ error: "unsupported_country" }, { status: 400 });
    }

    const sessionUserId = getSessionUserId(req);
    const targetId = sessionUserId ?? id;
    if (!targetId) {
      return NextResponse.json({ error: "not_authenticated" }, { status: 401 });
    }

    const user = await db.user.findUnique({ where: { id: targetId } });
    if (!user) {
      return NextResponse.json({ error: "unknown_user" }, { status: 404 });
    }

    // Password change: registered users must confirm their current password.
    let passwordHash: string | undefined;
    if (newPassword) {
      if (user.passwordHash) {
        if (!currentPassword || !verifyPassword(currentPassword, user.passwordHash)) {
          return NextResponse.json({ error: "wrong_password" }, { status: 403 });
        }
      }
      passwordHash = hashPassword(newPassword);
    }

    const updated = await db.user.update({
      where: { id: targetId },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(city !== undefined ? { city } : {}),
        ...(country !== undefined ? { country } : {}),
        ...(language !== undefined ? { language } : {}),
        ...(passwordHash ? { passwordHash } : {}),
      },
    });

    return NextResponse.json({ user: serialize(updated) });
  } catch (error) {
    console.error("PATCH /api/me failed", error);
    return NextResponse.json({ error: "Could not update user" }, { status: 500 });
  }
}
