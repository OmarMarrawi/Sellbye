"use client";

import { useRef, useState } from "react";
import { Heart, ImageIcon, MapPin } from "lucide-react";
import type { ListingDTO } from "@/lib/types";
import { displayPrice } from "@/lib/currency";
import { countryFlag } from "@/lib/cities";
import { cityName } from "@/lib/place-names";
import { timeAgo } from "@/lib/format";
import { useAppStore } from "@/store/app-store";
import { useToggleFavorite } from "@/hooks/use-marketplace";
import { useT } from "@/hooks/use-i18n";
import type { Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Listing card
 * ---------------------------------------------------------------------------
 * Micro-interactions layered from the outside in:
 *  1. whole card lifts 3px + gains a soft shadow (`.card-lift`)
 *  2. a brand gradient ring fades in around the edge (`.ring-gradient`)
 *  3. the photo scales 1.06 AND shifts a few px with the pointer (parallax)
 *  4. the favourite heart pops when tapped (`.animate-heart-pop`)
 * All of it is transform/opacity only, so it stays at 60fps on a phone.
 */
export function ListingCard({
  listing,
  className,
  ...rest
}: {
  listing: ListingDTO;
  className?: string;
} & React.HTMLAttributes<HTMLDivElement>) {
  const { userId, currency, language, navigate } = useAppStore();
  const t = useT();
  const toggleFavorite = useToggleFavorite(userId);
  const flag = countryFlag(listing.country);
  const imgWrapRef = useRef<HTMLDivElement>(null);
  const [popped, setPopped] = useState(false);

  const price =
    listing.priceType === "free"
      ? t("card.free")
      : listing.priceType === "swap"
        ? t("card.swap")
        : displayPrice(listing.price, listing.currency, listing.priceType, currency);

  const open = () => navigate({ view: "detail", listingId: listing.id });

  /* Pointer parallax — writes CSS vars only, never React state. */
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const el = imgWrapRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--px", `${x * 10}px`);
    el.style.setProperty("--py", `${y * 10}px`);
  };
  const resetParallax = () => {
    const el = imgWrapRef.current;
    if (!el) return;
    el.style.setProperty("--px", "0px");
    el.style.setProperty("--py", "0px");
  };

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
      onPointerMove={onPointerMove}
      onPointerLeave={resetParallax}
      {...rest}
      className={cn(
        "group card-lift ring-gradient relative cursor-pointer overflow-hidden rounded-2xl border border-border/70 bg-card focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
        className,
      )}
    >
      <div
        ref={imgWrapRef}
        className="relative aspect-square overflow-hidden bg-muted"
        style={{ ["--px" as string]: "0px", ["--py" as string]: "0px" }}
      >
        {listing.images[0] ? (
          <img
            src={listing.images[0]}
            alt={listing.title}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 size-full scale-[1.02] object-cover transition-transform duration-[600ms] ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform group-hover:scale-[1.07]"
            style={{
              transform:
                "scale(1.02) translate3d(var(--px), var(--py), 0)",
            }}
          />
        ) : (
          <div className="grid size-full place-items-center text-muted-foreground">
            <ImageIcon className="size-8" />
          </div>
        )}

        {/* Bottom scrim so the price pill always has contrast. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/35 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />

        {listing.featured && (
          <span className="absolute start-2 top-2 rounded-full bg-[var(--highlight)] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[oklch(0.28_0.06_70)] shadow-sm">
            {t("card.topAd")}
          </span>
        )}

        {/* "Verfügbar" wie bei einer Marktplatz-App: grünes Abzeichen auf
            aktiven Anzeigen, damit man auf einen Blick sieht, was noch da ist. */}
        {listing.status === "active" && (
          <span className="absolute start-2 top-2 rounded-full bg-[var(--success)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm">
            {t("card.available")}
          </span>
        )}

        {listing.status === "sold" && (
          <div className="absolute inset-0 grid place-items-center bg-background/60 backdrop-blur-[2px]">
            <span className="rounded-full bg-foreground px-3 py-1 text-xs font-bold uppercase text-background">
              {t("card.sold")}
            </span>
          </div>
        )}

        <button
          onClick={(e) => {
            e.stopPropagation();
            if (!userId) return;
            setPopped(true);
            window.setTimeout(() => setPopped(false), 440);
            toggleFavorite.mutate({ listingId: listing.id });
          }}
          className={cn(
            "press absolute end-2 top-2 grid size-9 place-items-center rounded-full border border-white/40 bg-background/70 shadow-sm backdrop-blur-md hover:bg-background/90",
            listing.isFavorite && "border-rose-200/60 dark:border-rose-500/30",
          )}
          aria-label={listing.isFavorite ? t("card.removeFavorite") : t("card.addFavorite")}
        >
          <Heart
            className={cn(
              "size-4 transition-colors",
              listing.isFavorite ? "fill-rose-500 text-rose-500" : "text-foreground/70",
              popped && "animate-heart-pop",
            )}
          />
        </button>
      </div>

      <div className="space-y-1 p-3">
        <p className="text-[15px] font-extrabold tracking-[-0.01em] text-foreground">{price}</p>
        <p className="line-clamp-2 min-h-10 text-sm leading-5 text-foreground/85">
          {listing.title}
        </p>
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="flex min-w-0 items-center gap-1 truncate">
            <MapPin className="size-3 shrink-0 text-primary/70" />
            <span className="truncate">
              {flag ? <span aria-hidden="true">{flag} </span> : null}
              {cityName(listing.city, language)}
            </span>
          </span>
          <span className="shrink-0">{timeAgo(listing.createdAt, language as Lang)}</span>
        </div>
      </div>
    </div>
  );
}

export function ListingCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("overflow-hidden rounded-2xl border border-border/70 bg-card", className)}>
      <Skeleton className="aspect-square rounded-none skeleton-shimmer" />
      <div className="space-y-2 p-3">
        <Skeleton className="h-5 w-20 skeleton-shimmer" />
        <Skeleton className="h-4 w-full skeleton-shimmer" />
        <Skeleton className="h-4 w-2/3 skeleton-shimmer" />
      </div>
    </div>
  );
}
