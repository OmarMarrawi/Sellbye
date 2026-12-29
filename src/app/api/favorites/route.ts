import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { z } from "zod";
import { mapListing } from "@/lib/dto";
import { resolveActor } from "@/lib/auth";
import { enforceRateLimit } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const limited = enforceRateLimit(req, "favorites-read", 600, 60_000);
  if (limited) return limited;
  try {
    const actor = resolveActor(req, req.nextUrl.searchParams.get("userId"));
    if (!actor.ok) {
      return NextResponse.json({ error: actor.error }, { status: actor.status });
    }
    const userId = actor.userId;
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
  const limited = enforceRateLimit(req, "favorites-toggle", 240, 60_000);
  if (limited) return limited;
  try {
    const parsed = ToggleSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }
    const actor = resolveActor(req, parsed.data.userId);
    if (!actor.ok) {
      return NextResponse.json({ error: actor.error }, { status: actor.status });
    }
    const userId = actor.userId;
    const { listingId } = parsed.data;

    const listing = await db.listing.findUnique({
      where: { id: listingId },
      select: { id: true, status: true },
    });
    if (!listing || listing.status === "deleted") {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });
    if (!user) {
      return NextResponse.json({ error: "Unknown user" }, { status: 400 });
    }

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
