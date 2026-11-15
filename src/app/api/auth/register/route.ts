import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { z } from "zod";
import {
  SESSION_COOKIE,
  SESSION_COOKIE_OPTIONS,
  SESSION_TTL_MS,
  createSessionToken,
  hashPassword,
} from "@/lib/auth";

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
  try {
    const parsed = RegisterSchema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) {
      const first = parsed.error.issues[0]?.message ?? "Invalid payload";
      return NextResponse.json({ error: first }, { status: 400 });
    }
    const { name, email, password, city, country, language } = parsed.data;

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
        language: language ?? "en",
      },
    });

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
      },
      { status: 201 },
    );
    res.cookies.set(
      SESSION_COOKIE,
      createSessionToken(user.id),
      { ...SESSION_COOKIE_OPTIONS, maxAge: SESSION_TTL_MS / 1000 },
    );
    return res;
  } catch (error) {
    console.error("POST /api/auth/register failed", error);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
