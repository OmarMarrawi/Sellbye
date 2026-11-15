"use client";

import { Heart, ImageIcon } from "lucide-react";
import type { ListingDTO } from "@/lib/types";
import { displayPrice } from "@/lib/currency";
import { countryFlag } from "@/lib/cities";
import { timeAgo } from "@/lib/format";
import { useAppStore } from "@/store/app-store";
import { useToggleFavorite } from "@/hooks/use-marketplace";
import { useT } from "@/hooks/use-i18n";
import type { Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

export function ListingCard({
  listing,
  className,
}: {
  listing: ListingDTO;
  className?: string;
}) {
  const { userId, currency, language, navigate } = useAppStore();
  const t = useT();
  const toggleFavorite = useToggleFavorite(userId);
  const flag = countryFlag(listing.country);
  const price =
    listing.priceType === "free"
      ? t("card.free")
      : listing.priceType === "swap"
        ? t("card.swap")
        : displayPrice(listing.price, listing.currency, listing.priceType, currency);

  const open = () => navigate({ view: "detail", listingId: listing.id });

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={open}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      }}
      className={cn(
        "group relative cursor-pointer overflow-hidden rounded-xl border bg-card transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      <div className="relative aspect-square overflow-hidden bg-muted">
        {listing.images[0] ? (
          <img
            src={listing.images[0]}
            alt={listing.title}
            loading="lazy"
            className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="grid size-full place-items-center text-muted-foreground">
            <ImageIcon className="size-8" />
          </div>
        )}

        {listing.featured && (
          <span className="absolute start-2 top-2 rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-amber-950">
            {t("card.topAd")}
          </span>
        )}

        {listing.status === "sold" && (
          <div className="absolute inset-0 grid place-items-center bg-background/60">
            <span className="rounded bg-foreground px-2 py-1 text-xs font-bold uppercase text-background">
              {t("card.sold")}
            </span>
          </div>
        )}

        <button
          onClick={(e) => {
            e.stopPropagation();
            if (!userId) return;
            toggleFavorite.mutate({ listingId: listing.id });
          }}
          className="absolute end-2 top-2 grid size-8 place-items-center rounded-full bg-background/80 shadow-sm backdrop-blur transition hover:scale-110"
          aria-label={
            listing.isFavorite
              ? t("card.removeFavorite")
              : t("card.addFavorite")
          }
        >
          <Heart
            className={cn(
              "size-4",
              listing.isFavorite ? "fill-rose-500 text-rose-500" : "text-foreground/70",
            )}
          />
        </button>
      </div>

      <div className="space-y-1 p-3">
        <p className="text-[15px] font-bold leading-tight">{price}</p>
        <p className="line-clamp-2 min-h-10 text-sm leading-5 text-foreground/90">
          {listing.title}
        </p>
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="truncate">
            {flag ? <span aria-hidden="true">{flag} </span> : null}
            {listing.city}, {listing.country}
          </span>
          <span className="shrink-0">{timeAgo(listing.createdAt, language as Lang)}</span>
        </div>
      </div>
    </div>
  );
}

export function ListingCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("overflow-hidden rounded-xl border bg-card", className)}>
      <Skeleton className="aspect-square rounded-none" />
      <div className="space-y-2 p-3">
        <Skeleton className="h-5 w-20" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    </div>
  );
}
