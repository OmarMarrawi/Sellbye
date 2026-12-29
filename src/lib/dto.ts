import type { PrismaClient } from "@prisma/client";
import type { Currency, ListingStatus, ListingDTO, PriceType, Condition } from "./types";

type PrismaListing = {
  id: string;
  title: string;
  description: string;
  price: number;
  currency: string;
  priceType: string;
  condition: string;
  city: string;
  country: string;
  images: string;
  status: string;
  views: number;
  featured: boolean;
  delivery: boolean;
  createdAt: Date;
  category: {
    id: string;
    slug: string;
    name: string;
    icon: string;
    path?: string;
    depth?: number;
    names?: string;
  };
  seller: {
    id: string;
    name: string;
    city: string;
    country: string;
    isDemoSeller: boolean;
    createdAt: Date;
  };
  _count?: { favorites: number };
};

export function parseImages(images: string): string[] {
  try {
    const parsed = JSON.parse(images);
    return Array.isArray(parsed) ? parsed.filter((u) => typeof u === "string") : [];
  } catch {
    return [];
  }
}

/** English name from the localized names JSON, falling back to `name`. */
function localizedName(category: { name: string; names?: string }): string {
  if (!category.names) return category.name;
  try {
    const parsed = JSON.parse(category.names);
    return typeof parsed?.en === "string" ? parsed.en : category.name;
  } catch {
    return category.name;
  }
}

export function mapListing(
  listing: PrismaListing,
  viewerId?: string | null,
  favoriteIds?: Set<string>,
): ListingDTO {
  return {
    id: listing.id,
    title: listing.title,
    description: listing.description,
    price: listing.price,
    currency: listing.currency as Currency,
    priceType: listing.priceType as PriceType,
    condition: listing.condition as Condition,
    category: {
      id: listing.category.id,
      slug: listing.category.slug,
      name: localizedName(listing.category),
      icon: listing.category.icon,
      path: listing.category.path ?? listing.category.slug,
      depth: listing.category.depth ?? 1,
    },
    seller: {
      id: listing.seller.id,
      name: listing.seller.name,
      city: listing.seller.city,
      country: listing.seller.country,
      isDemoSeller: listing.seller.isDemoSeller,
      createdAt: listing.seller.createdAt.toISOString(),
    },
    city: listing.city,
    country: listing.country,
    images: parseImages(listing.images),
    status: listing.status as ListingStatus,
    views: listing.views,
    featured: listing.featured,
    delivery: listing.delivery,
    createdAt: listing.createdAt.toISOString(),
    favoriteCount: listing._count?.favorites ?? 0,
    isFavorite: viewerId ? (favoriteIds?.has(listing.id) ?? false) : false,
  };
}

/** Load the set of listing ids the viewer has favorited. */
export async function viewerFavoriteIds(
  db: PrismaClient,
  viewerId?: string | null,
): Promise<Set<string>> {
  if (!viewerId) return new Set();
  const rows = await db.favorite.findMany({
    where: { userId: viewerId },
    select: { listingId: true },
  });
  return new Set(rows.map((r) => r.listingId));
}
