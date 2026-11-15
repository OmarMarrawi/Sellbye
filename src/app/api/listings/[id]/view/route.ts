import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function POST(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const listing = await db.listing.update({
      where: { id },
      data: { views: { increment: 1 } },
      select: { views: true },
    });
    return NextResponse.json({ views: listing.views });
  } catch (error) {
    console.error("POST /api/listings/[id]/view failed", error);
    return NextResponse.json({ error: "Could not count view" }, { status: 500 });
  }
}
