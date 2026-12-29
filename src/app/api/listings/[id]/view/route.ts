import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { enforceRateLimit } from "@/lib/http";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const limited = enforceRateLimit(req, "view", 60, 60_000, id);
    if (limited) return limited;

    const listing = await db.listing.findUnique({
      where: { id },
      select: { id: true, status: true },
    });
    if (!listing || listing.status === "deleted") {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }
    const updated = await db.listing.update({
      where: { id },
      data: { views: { increment: 1 } },
      select: { views: true },
    });
    return NextResponse.json({ views: updated.views });
  } catch (error) {
    console.error("POST /api/listings/[id]/view failed", error);
    return NextResponse.json({ error: "Could not count view" }, { status: 500 });
  }
}
