import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { z } from "zod";
import {
  SESSION_COOKIE,
  SESSION_TTL_MS,
  createSessionToken,
  sessionCookieOptions,
  verifyPassword,
} from "@/lib/auth";
import { enforceRateLimit } from "@/lib/http";

export const dynamic = "force-dynamic";

const LoginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(120),
  password: z.string().min(1).max(72),
});

export async function POST(req: NextRequest) {
  const limited = enforceRateLimit(req, "login", 30, 10 * 60_000);
  if (limited) return limited;
  try {
    const parsed = LoginSchema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) {
      return NextResponse.json({ error: "invalid" }, { status: 400 });
    }
    const { email, password } = parsed.data;

    const user = await db.user.findUnique({ where: { email } });
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json({ error: "invalid" }, { status: 401 });
    }

    const token = createSessionToken(user.id);
    const res = NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        city: user.city,
        country: user.country,
        language: user.language,
        isDemoSeller: user.isDemoSeller,
        createdAt: user.createdAt.toISOString(),
      },
      token,
    });
    res.cookies.set(SESSION_COOKIE, token, {
      ...sessionCookieOptions(req),
      maxAge: SESSION_TTL_MS / 1000,
    });
    return res;
  } catch (error) {
    console.error("POST /api/auth/login failed", error);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
