import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { z } from "zod";
import { mapListing, viewerFavoriteIds } from "@/lib/dto";
import type { SortOption } from "@/lib/types";
import { categorySlugsForFilter } from "@/lib/category-tree";
import { resolveActor } from "@/lib/auth";
import { enforceRateLimit } from "@/lib/http";
import { ACTIVE_COUNTRY_NAMES } from "@/lib/cities";

export const dynamic = "force-dynamic";

const VALID_SORTS: SortOption[] = ["newest", "price_asc", "price_desc", "popular"];

export async function GET(req: NextRequest) {
  const limited = enforceRateLimit(req, "listings-read", 600, 60_000);
  if (limited) return limited;
  try {
    const sp = req.nextUrl.searchParams;
    const page = Math.max(1, Number(sp.get("page") ?? 1) || 1);
    const pageSize = Math.min(48, Math.max(1, Number(sp.get("pageSize") ?? 24) || 24));
    const q = (sp.get("q") ?? "").trim();
    const category = sp.get("category") ?? undefined;
    const conditions = (sp.get("conditions") ?? "")
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean);
    const min = sp.get("min") ? Number(sp.get("min")) : undefined;
    const max = sp.get("max") ? Number(sp.get("max")) : undefined;
    const location = (sp.get("location") ?? "").trim();
    const country = (sp.get("country") ?? "").trim();
    // Sellbye ist nur für Syrien und Deutschland geöffnet.
    if (country && !(ACTIVE_COUNTRY_NAMES as readonly string[]).includes(country)) {
      return NextResponse.json({ items: [], total: 0, page, pageSize, hasMore: false });
    }
    const sellerId = sp.get("sellerId") ?? undefined;
    const excludeId = sp.get("excludeId") ?? undefined;
    const featured = sp.get("featured") === "1" ? true : undefined;
    const viewerId = sp.get("viewerId") ?? undefined;
    const statusParam = sp.get("status") ?? "active";
    const sortParam = sp.get("sort") ?? "newest";
    const sort: SortOption = VALID_SORTS.includes(sortParam as SortOption)
      ? (sortParam as SortOption)
      : "newest";

    const where = {
      status:
        statusParam === "all"
          ? { in: ["active", "sold"] }
          : statusParam === "sold"
            ? "sold"
            : "active",
      // Free-text search matches title/description AND location (city/country),
      // so users can find e.g. "iPhone" or "Berlin" with one query.
      ...(q
        ? {
            OR: [
              { title: { contains: q } },
              { description: { contains: q } },
              { city: { contains: q } },
              { country: { contains: q } },
            ],
          }
        : {}),
      // A filter value is a category path ("fashion/women"); it matches the
      // category row itself plus every direct child, so picking a parent
      // still shows everything below it.
      ...(category
        ? { category: { is: { slug: { in: categorySlugsForFilter(category) } } } }
        : {}),
      ...(conditions.length ? { condition: { in: conditions } } : {}),
      ...(min !== undefined && !Number.isNaN(min) ? { price: { gte: min } } : {}),
      ...(max !== undefined && !Number.isNaN(max) ? { price: { lte: max } } : {}),
      ...(location ? { city: { contains: location } } : {}),
      country: country || { in: [...ACTIVE_COUNTRY_NAMES] },
      ...(sellerId ? { sellerId } : {}),
      ...(excludeId ? { id: { not: excludeId } } : {}),
      ...(featured !== undefined ? { featured } : {}),
    };

    const orderBy =
      sort === "price_asc"
        ? { price: "asc" as const }
        : sort === "price_desc"
          ? { price: "desc" as const }
          : sort === "popular"
            ? { views: "desc" as const }
            : { createdAt: "desc" as const };

    const [rows, total, favIds] = await Promise.all([
      db.listing.findMany({
        where,
        orderBy: [orderBy],
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          category: true,
          seller: true,
          _count: { select: { favorites: true } },
        },
      }),
      db.listing.count({ where }),
      viewerFavoriteIds(db, viewerId),
    ]);

    return NextResponse.json({
      items: rows.map((row) => mapListing(row, viewerId, favIds)),
      total,
      page,
      pageSize,
      hasMore: page * pageSize < total,
    });
  } catch (error) {
    console.error("GET /api/listings failed", error);
    return NextResponse.json({ error: "Could not load listings" }, { status: 500 });
  }
}

const CreateSchema = z.object({
  userId: z.string().min(1),
  title: z.string().trim().min(3).max(100),
  description: z.string().trim().min(10).max(5000),
  price: z.number().min(0).max(10_000_000),
  currency: z.enum(["EUR", "USD", "GBP", "SYP"]),
  priceType: z.enum(["fixed", "negotiable", "free", "swap"]),
  condition: z.enum(["new", "like_new", "good", "used"]),
  categorySlug: z.string().min(1),
  city: z.string().trim().min(1).max(80),
  country: z.string().trim().min(1).max(80),
  images: z.array(z.string().min(1).max(4_000_000)).max(8).default([]),
  delivery: z.boolean().default(false),
});

export async function POST(req: NextRequest) {
  const limited = enforceRateLimit(req, "listing-create", 40, 10 * 60_000);
  if (limited) return limited;
  try {
    const parsed = CreateSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid payload" },
        { status: 400 },
      );
    }
    const data = parsed.data;
    if (!(ACTIVE_COUNTRY_NAMES as readonly string[]).includes(data.country)) {
      return NextResponse.json({ error: "Unsupported country" }, { status: 400 });
    }
    const actor = resolveActor(req, data.userId);
    if (!actor.ok) {
      return NextResponse.json({ error: actor.error }, { status: actor.status });
    }

    const user = await db.user.findUnique({ where: { id: actor.userId } });
    if (!user) {
      return NextResponse.json({ error: "Unknown user" }, { status: 400 });
    }
    // The picker sends the category path; older clients send a plain slug.
    const category =
      (await db.category.findFirst({ where: { path: data.categorySlug } })) ??
      (await db.category.findUnique({ where: { slug: data.categorySlug } }));
    if (!category) {
      return NextResponse.json({ error: "Unknown category" }, { status: 400 });
    }

    const listing = await db.listing.create({
      data: {
        title: data.title,
        description: data.description,
        price: data.priceType === "free" || data.priceType === "swap" ? 0 : data.price,
        currency: data.currency,
        priceType: data.priceType,
        condition: data.condition,
        categoryId: category.id,
        sellerId: user.id,
        city: data.city,
        country: data.country,
        images: JSON.stringify(data.images),
        delivery: data.delivery,
      },
      include: {
        category: true,
        seller: true,
        _count: { select: { favorites: true } },
      },
    });

    return NextResponse.json(
      { listing: mapListing(listing, user.id, new Set()) },
      { status: 201 },
    );
  } catch (error) {
    console.error("POST /api/listings failed", error);
    return NextResponse.json({ error: "Could not create listing" }, { status: 500 });
  }
}
