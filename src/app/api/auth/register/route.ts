import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { z } from "zod";
import {
  SESSION_COOKIE,
  SESSION_TTL_MS,
  createSessionToken,
  hashPassword,
  sessionCookieOptions,
} from "@/lib/auth";
import { enforceRateLimit } from "@/lib/http";
import { ACTIVE_COUNTRY_NAMES } from "@/lib/cities";

export const dynamic = "force-dynamic";

const RegisterSchema = z.object({
  name: z.string().trim().min(2).max(60),
  email: z.string().trim().toLowerCase().email().max(120),
  password: z.string().min(8).max(72),
  city: z.string().trim().max(80).optional(),
  country: z.string().trim().max(80).optional(),
  language: z.string().max(8).optional(),
});

export async function POST(req: NextRequest) {
  const limited = enforceRateLimit(req, "register", 20, 10 * 60_000);
  if (limited) return limited;
  try {
    const parsed = RegisterSchema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) {
      const first = parsed.error.issues[0]?.message ?? "Invalid payload";
      return NextResponse.json({ error: first }, { status: 400 });
    }
    const { name, email, password, city, country, language } = parsed.data;
    if (country && !(ACTIVE_COUNTRY_NAMES as readonly string[]).includes(country)) {
      return NextResponse.json({ error: "unsupported_country" }, { status: 400 });
    }

    const existing = await db.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "email_in_use" }, { status: 409 });
    }

    const user = await db.user.create({
      data: {
        name,
        email,
        passwordHash: hashPassword(password),
        city: city ?? "",
        country: country ?? "",
        language: language ?? "de",
      },
    });

    const token = createSessionToken(user.id);
    const res = NextResponse.json(
      {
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
      },
      { status: 201 },
    );
    res.cookies.set(SESSION_COOKIE, token, {
      ...sessionCookieOptions(req),
      maxAge: SESSION_TTL_MS / 1000,
    });
    return res;
  } catch (error) {
    console.error("POST /api/auth/register failed", error);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
