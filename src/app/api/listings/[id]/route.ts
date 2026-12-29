import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { z } from "zod";
import { mapListing, viewerFavoriteIds } from "@/lib/dto";
import { resolveActor } from "@/lib/auth";
import { enforceRateLimit } from "@/lib/http";
import { ACTIVE_COUNTRY_NAMES } from "@/lib/cities";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  const limited = enforceRateLimit(req, "listing-read", 600, 60_000);
  if (limited) return limited;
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
    const activeCountries: string[] = [...ACTIVE_COUNTRY_NAMES];
    if (!listing || listing.status === "deleted" || !activeCountries.includes(listing.country)) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    const favIds = await viewerFavoriteIds(db, viewerId);

    const similarRows = await db.listing.findMany({
      where: {
        categoryId: listing.categoryId,
        status: "active",
        country: { in: activeCountries },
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
  /* Status only: the "mark sold / activate" buttons. */
  status: z.enum(["active", "sold", "deleted"]).optional(),
  /* Edit fields: only sent by the edit form, all optional so a status-only
     PATCH keeps working. */
  title: z.string().trim().min(3).max(100).optional(),
  description: z.string().trim().min(10).max(5000).optional(),
  price: z.number().min(0).max(10_000_000).optional(),
  currency: z.enum(["EUR", "USD", "GBP", "SYP"]).optional(),
  priceType: z.enum(["fixed", "negotiable", "free", "swap"]).optional(),
  condition: z.enum(["new", "like_new", "good", "used"]).optional(),
  categorySlug: z.string().min(1).optional(),
  city: z.string().trim().min(1).max(80).optional(),
  country: z.string().trim().min(1).max(80).optional(),
  images: z.array(z.string().min(1).max(4_000_000)).max(8).optional(),
  delivery: z.boolean().optional(),
});

export async function PATCH(req: NextRequest, { params }: Params) {
  const limited = enforceRateLimit(req, "listing-update", 120, 10 * 60_000);
  if (limited) return limited;
  try {
    const { id } = await params;
    const parsed = PatchSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }
    const actor = resolveActor(req, parsed.data.userId);
    if (!actor.ok) {
      return NextResponse.json({ error: actor.error }, { status: actor.status });
    }

    const listing = await db.listing.findUnique({ where: { id } });
    if (!listing) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }
    if (listing.sellerId !== actor.userId) {
      return NextResponse.json({ error: "Not your listing" }, { status: 403 });
    }

    const d = parsed.data;
    if (
      d.country !== undefined &&
      !(ACTIVE_COUNTRY_NAMES as readonly string[]).includes(d.country)
    ) {
      return NextResponse.json({ error: "Unsupported country" }, { status: 400 });
    }

    /* Category may be sent as a path ("electronics/tvs") or a slug. Resolve
       it the same way the create route does, so editing a listing to another
       category works for every tree level. */
    let categoryId: string | undefined;
    if (d.categorySlug) {
      const byPath = await db.category.findFirst({ where: { path: d.categorySlug } });
      const cat =
        byPath ??
        (await db.category.findFirst({ where: { slug: d.categorySlug } })) ??
        (await db.category.findFirst({ where: { slug: d.categorySlug.split("/").pop() } }));
      if (!cat) {
        return NextResponse.json({ error: "Category not found" }, { status: 400 });
      }
      categoryId = cat.id;
    }

    /* Free/swap listings always carry price 0, also when switching type on
       edit (mirrors the create route). */
    const nextPriceType = d.priceType ?? listing.priceType;
    const nextPrice =
      nextPriceType === "free" || nextPriceType === "swap" ? 0 : d.price;

    const updated = await db.listing.update({
      where: { id },
      data: {
        ...(d.status ? { status: d.status } : {}),
        ...(d.title !== undefined ? { title: d.title } : {}),
        ...(d.description !== undefined ? { description: d.description } : {}),
        ...(nextPrice !== undefined ? { price: nextPrice } : {}),
        ...(d.currency !== undefined ? { currency: d.currency } : {}),
        ...(d.priceType !== undefined ? { priceType: d.priceType } : {}),
        ...(d.condition !== undefined ? { condition: d.condition } : {}),
        ...(categoryId ? { categoryId } : {}),
        ...(d.city !== undefined ? { city: d.city } : {}),
        ...(d.country !== undefined ? { country: d.country } : {}),
        ...(d.images !== undefined ? { images: JSON.stringify(d.images) } : {}),
        ...(d.delivery !== undefined ? { delivery: d.delivery } : {}),
      },
      include: {
        category: true,
        seller: true,
        _count: { select: { favorites: true } },
      },
    });
    return NextResponse.json({ listing: mapListing(updated, actor.userId) });
  } catch (error) {
    console.error("PATCH /api/listings/[id] failed", error);
    return NextResponse.json({ error: "Could not update listing" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const limited = enforceRateLimit(req, "listing-delete", 60, 10 * 60_000);
  if (limited) return limited;
  try {
    const { id } = await params;
    const actor = resolveActor(req, req.nextUrl.searchParams.get("userId"));
    if (!actor.ok) {
      return NextResponse.json({ error: actor.error }, { status: actor.status });
    }
    const listing = await db.listing.findUnique({ where: { id } });
    if (!listing) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }
    if (listing.sellerId !== actor.userId) {
      return NextResponse.json({ error: "Not your listing" }, { status: 403 });
    }
    await db.listing.update({ where: { id }, data: { status: "deleted" } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/listings/[id] failed", error);
    return NextResponse.json({ error: "Could not delete listing" }, { status: 500 });
  }
}
