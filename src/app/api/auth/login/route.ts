import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { z } from "zod";
import {
  SESSION_COOKIE,
  SESSION_COOKIE_OPTIONS,
  SESSION_TTL_MS,
  createSessionToken,
  verifyPassword,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

const LoginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(120),
  password: z.string().min(1).max(72),
});

export async function POST(req: NextRequest) {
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
    });
    res.cookies.set(
      SESSION_COOKIE,
      createSessionToken(user.id),
      { ...SESSION_COOKIE_OPTIONS, maxAge: SESSION_TTL_MS / 1000 },
    );
    return res;
  } catch (error) {
    console.error("POST /api/auth/login failed", error);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
