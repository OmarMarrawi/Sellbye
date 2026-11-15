import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { z } from "zod";
import { mapListing, viewerFavoriteIds } from "@/lib/dto";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const viewerId = req.nextUrl.searchParams.get("viewerId") ?? undefined;

    const listing = await db.listing.findUnique({
      where: { id },
      include: {
        category: true,
        seller: true,
        _count: { select: { favorites: true } },
      },
    });
    if (!listing || listing.status === "deleted") {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    const favIds = await viewerFavoriteIds(db, viewerId);

    const similarRows = await db.listing.findMany({
      where: {
        categoryId: listing.categoryId,
        status: "active",
        id: { not: listing.id },
      },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      take: 6,
      include: {
        category: true,
        seller: true,
        _count: { select: { favorites: true } },
      },
    });

    return NextResponse.json({
      listing: mapListing(listing, viewerId, favIds),
      similar: similarRows.map((row) => mapListing(row, viewerId, favIds)),
    });
  } catch (error) {
    console.error("GET /api/listings/[id] failed", error);
    return NextResponse.json({ error: "Could not load listing" }, { status: 500 });
  }
}

const PatchSchema = z.object({
  userId: z.string().min(1),
  status: z.enum(["active", "sold", "deleted"]),
});

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const parsed = PatchSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const listing = await db.listing.findUnique({ where: { id } });
    if (!listing) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }
    if (listing.sellerId !== parsed.data.userId) {
      return NextResponse.json({ error: "Not your listing" }, { status: 403 });
    }

    const updated = await db.listing.update({
      where: { id },
      data: { status: parsed.data.status },
      include: {
        category: true,
        seller: true,
        _count: { select: { favorites: true } },
      },
    });
    return NextResponse.json({ listing: mapListing(updated, parsed.data.userId) });
  } catch (error) {
    console.error("PATCH /api/listings/[id] failed", error);
    return NextResponse.json({ error: "Could not update listing" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const userId = req.nextUrl.searchParams.get("userId");
    if (!userId) {
      return NextResponse.json({ error: "userId required" }, { status: 400 });
    }
    const listing = await db.listing.findUnique({ where: { id } });
    if (!listing) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }
    if (listing.sellerId !== userId) {
      return NextResponse.json({ error: "Not your listing" }, { status: 403 });
    }
    await db.listing.update({ where: { id }, data: { status: "deleted" } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/listings/[id] failed", error);
    return NextResponse.json({ error: "Could not delete listing" }, { status: 500 });
  }
}
