import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Liveness/readiness probe for container orchestrators and uptime checks. */
export async function GET() {
  let database = false;
  try {
    await db.$queryRaw`SELECT 1`;
    database = true;
  } catch {
    database = false;
  }
  const secret = process.env.AUTH_SECRET?.trim() ?? "";
  return NextResponse.json(
    {
      ok: database,
      database: database ? "up" : "down",
      authSecretConfigured: secret.length >= 16,
      timestamp: new Date().toISOString(),
    },
    {
      status: database ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
