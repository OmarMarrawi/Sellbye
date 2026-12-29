import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { suggestPrice } from "@/lib/ai";
import { enforceRateLimit } from "@/lib/http";

export const dynamic = "force-dynamic";

const Schema = z.object({
  title: z.string().trim().min(1).max(120),
  categorySlug: z.string().trim().min(1),
  categoryName: z.string().trim().min(1),
  condition: z.enum(["new", "like_new", "good", "used"]),
  currency: z.enum(["EUR", "USD", "GBP"]),
  description: z.string().max(1000).optional(),
});

export async function POST(req: NextRequest) {
  const limited = enforceRateLimit(req, "ai-price", 20, 60_000);
  if (limited) return limited;
  try {
    const parsed = Schema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }
    const suggestion = await suggestPrice(parsed.data);
    return NextResponse.json({ suggestion });
  } catch (error) {
    console.error("POST /api/ai/price failed", error);
    return NextResponse.json({ error: "Could not suggest a price" }, { status: 500 });
  }
}
