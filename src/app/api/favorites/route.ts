import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { z } from "zod";
import { mapListing } from "@/lib/dto";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const userId = req.nextUrl.searchParams.get("userId");
    if (!userId) {
      return NextResponse.json({ error: "userId required" }, { status: 400 });
    }
    const favorites = await db.favorite.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: {
        listing: {
          include: {
            category: true,
            seller: true,
            _count: { select: { favorites: true } },
          },
        },
      },
    });
    const favIds = new Set(favorites.map((f) => f.listingId));
    const items = favorites
      .filter((f) => f.listing.status !== "deleted")
      .map((f) => mapListing(f.listing, userId, favIds));
    return NextResponse.json({ items });
  } catch (error) {
    console.error("GET /api/favorites failed", error);
    return NextResponse.json({ error: "Could not load favorites" }, { status: 500 });
  }
}

const ToggleSchema = z.object({
  userId: z.string().min(1),
  listingId: z.string().min(1),
});

/** Toggle a favorite. Returns the new state. */
export async function POST(req: NextRequest) {
  try {
    const parsed = ToggleSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }
    const { userId, listingId } = parsed.data;

    const existing = await db.favorite.findUnique({
      where: { userId_listingId: { userId, listingId } },
    });
    if (existing) {
      await db.favorite.delete({ where: { id: existing.id } });
    } else {
      await db.favorite.create({ data: { userId, listingId } });
    }
    const favoriteCount = await db.favorite.count({ where: { listingId } });
    return NextResponse.json({ favorited: !existing, favoriteCount });
  } catch (error) {
    console.error("POST /api/favorites failed", error);
    return NextResponse.json({ error: "Could not toggle favorite" }, { status: 500 });
  }
}
