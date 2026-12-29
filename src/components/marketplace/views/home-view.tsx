"use client";

import { useMemo, useState } from "react";
import { ArrowRight, ChevronRight, MapPin, Search, Sparkles } from "lucide-react";
import { useAppStore } from "@/store/app-store";
import { useT, useCategoryName } from "@/hooks/use-i18n";
import {
  useCategories,
  useListings,
  type ListingsFilters,
} from "@/hooks/use-marketplace";
import { ListingCard, ListingCardSkeleton } from "../listing-card";
import { placeLabel } from "@/lib/place-names";
import { useScrollReveal } from "../use-reveal";
import { categoryIcon } from "@/lib/icons";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/* Category tiles: a restrained set of tints on the warm ground instead of a
   rainbow. Every hue sits at the same lightness and low chroma, so the grid
   reads as one system, and the brand teal is reserved for the first tile. */
const TILE_STYLES: Record<string, string> = {
  electronics: "bg-primary/12 text-primary dark:bg-primary/20",
  "phones-tablets": "bg-teal-100/70 text-teal-800 dark:bg-teal-500/15 dark:text-teal-300",
  computers: "bg-sky-100/70 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300",
  fashion: "bg-rose-100/70 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300",
  vehicles: "bg-slate-200/70 text-slate-800 dark:bg-slate-500/15 dark:text-slate-300",
  property: "bg-amber-100/70 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  services: "bg-indigo-100/70 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300",
  "diy-tools": "bg-stone-200/70 text-stone-800 dark:bg-stone-500/15 dark:text-stone-300",
  "kitchen-dining": "bg-orange-100/70 text-orange-800 dark:bg-orange-500/15 dark:text-orange-300",
  animals: "bg-lime-100/70 text-lime-800 dark:bg-lime-500/15 dark:text-lime-300",
  agriculture: "bg-emerald-100/70 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
  food: "bg-yellow-100/70 text-yellow-800 dark:bg-yellow-500/15 dark:text-yellow-300",
  furniture: "bg-amber-100/70 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  lessons: "bg-violet-100/70 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300",
  sports: "bg-cyan-100/70 text-cyan-800 dark:bg-cyan-500/15 dark:text-cyan-300",
  free: "bg-primary/12 text-primary dark:bg-primary/20",
};

export function HomeView() {
  const { userId, location, locationCountry, navigate, searchQuery, setSearchQuery, language } =
    useAppStore();
  const t = useT();
  const categoryName = useCategoryName();
  const [heroQuery, setHeroQuery] = useState(searchQuery);
  useScrollReveal(`${location}-${locationCountry}`);

  const baseFilters = useMemo<ListingsFilters>(
    () => ({
      status: "active",
      sort: "newest",
      location: location ?? undefined,
      country: locationCountry ?? undefined,
      pageSize: 20,
    }),
    [location, locationCountry],
  );
  const featuredFilters = useMemo<ListingsFilters>(
    () => ({ ...baseFilters, featured: true, pageSize: 8 }),
    [baseFilters],
  );

  const { data: categories, isLoading: categoriesLoading } = useCategories();
  const featured = useListings(featuredFilters, userId);
  const latest = useListings(baseFilters, userId);

  const featuredItems = (featured.data?.pages ?? []).flatMap((p) => p.items);
  const latestItems = (latest.data?.pages ?? []).flatMap((p) => p.items);

  // Place names follow the interface language ("Syria" -> "سوريا").
  const place = placeLabel(location, locationCountry, language);

  const submitHero = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchQuery(heroQuery);
    navigate({ view: "search" });
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-3 py-5 sm:px-4 sm:py-6">
      {/* ------------------------------------------------------------------
          Hero — aurora mesh + dot grid (parallax layers) + pointer spotlight.
          Three stacked layers moving at different rates create depth without
          a single line of JS animation: it is all CSS keyframes + one var.
         ------------------------------------------------------------------ */}
      <section className="relative mb-7 overflow-hidden rounded-3xl border border-border/60 bg-card/70 p-6 shadow-[var(--shadow-2)] sm:p-9">
        <div aria-hidden="true" className="aurora" />
        <div
          aria-hidden="true"
          className="dot-grid pointer-events-none absolute inset-0 text-foreground/[0.07] [mask-image:radial-gradient(60%_60%_at_50%_40%,#000,transparent)]"
        />

        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-primary">
            <Sparkles className="size-3.5" />
            {t("home.topPicks")}
          </span>

          <h1 className="mt-4 text-3xl font-extrabold leading-[1.08] tracking-[-0.03em] sm:text-4xl lg:text-[2.75rem]">
            <span className="text-brand-gradient">
              {t("home.heroTitle")}
            </span>
          </h1>

          <p className="mt-3 flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin className="size-4 shrink-0 text-primary" />
            {location ? (
              <span>{t("home.browsingNear", { place })}</span>
            ) : locationCountry ? (
              <span>{t("home.browsingIn", { place })}</span>
            ) : (
              t("home.browsingWorldwide")
            )}
          </p>

          {/* Search moved into the hero: the single strongest call to action
              belongs to the biggest visual element, not only the header. */}
          <form onSubmit={submitHero} className="mt-6 flex max-w-xl gap-2" role="search">
            <div className="group relative flex-1">
              <Search className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary" />
              <input
                value={heroQuery}
                onChange={(e) => setHeroQuery(e.target.value)}
                placeholder={t("header.searchPlaceholder")}
                aria-label={t("header.searchPlaceholderMobile")}
                className="h-12 w-full rounded-full border border-border/80 bg-background/80 ps-11 pe-4 text-sm shadow-[var(--shadow-1)] outline-none backdrop-blur transition-all placeholder:text-muted-foreground focus:border-primary/50 focus:bg-background focus:shadow-[0_0_0_4px_oklch(0.29_0.032_254/0.14)]"
              />
            </div>
            <Button type="submit" size="lg" className="shine shrink-0 rounded-full px-5 sm:px-6">
              <ArrowRight className="size-4 rtl:rotate-180" />
            </Button>
          </form>
        </div>

        {/* Floating glass stat chips — depth without noise, hidden from AT. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute end-8 top-8 hidden lg:block"
        >
          <div className="glass animate-float rounded-2xl border border-white/50 px-4 py-3 shadow-[var(--shadow-2)]">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              {t("home.freshAds")}
            </span>
            <span className="text-xl font-extrabold text-brand-gradient">
              {latest.data?.pages[0]?.total ?? "—"}
            </span>
          </div>
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute end-40 top-28 hidden animate-float [animation-delay:-2s] xl:block"
        >
          <div className="glass rounded-2xl border border-white/50 px-3.5 py-2.5 shadow-[var(--shadow-2)]">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              {t("home.categories")}
            </span>
            <span className="text-lg font-extrabold text-brand-gradient">
              {(categories ?? []).length || "—"}
            </span>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section aria-label={t("home.categories")} className="mb-8">
        <div className="min-h-[86px] grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-12">
          {categoriesLoading
            ? Array.from({ length: 12 }).map((_, i) => (
                <Skeleton key={i} className="h-[86px] rounded-2xl skeleton-shimmer" />
              ))
            : (categories ?? []).map((c, i) => {
                const Icon = categoryIcon(c.icon);
                return (
                  <button
                    key={c.slug}
                    onClick={() => navigate({ view: "search", categorySlug: c.slug })}
                    className="group relative flex flex-col items-center gap-2 rounded-2xl border border-border/60 bg-card p-2.5 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 hover:border-primary/30 hover:shadow-[var(--shadow-2)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 active:scale-[0.97]"
                  >
                    <span
                      className={cn(
                        "grid size-10 place-items-center rounded-full transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:scale-110 group-hover:rotate-[-6deg]",
                        TILE_STYLES[c.slug] ?? "bg-muted text-foreground",
                      )}
                    >
                      <Icon className="size-5" />
                    </span>
                    <span className="text-center text-[11px] font-semibold leading-tight">
                      {categoryName(c.slug, c.name)}
                    </span>
                  </button>
                );
              })}
        </div>
      </section>

      {/* Featured */}
      {featuredItems.length > 0 && (
        <section aria-label={t("home.topPicks")} className="mb-8">
          <SectionHeading
            title={t("home.topPicks")}
            action={t("common.seeAll")}
            onAction={() => navigate({ view: "search" })}
          />
          <div className="edge-fade-x -mx-3 flex snap-x gap-3 overflow-x-auto px-3 pb-2 scrollbar-slim sm:mx-0 sm:px-0">
            {featuredItems.map((l) => (
              <ListingCard
                key={l.id}
                listing={l}
                className="w-48 shrink-0 snap-start sm:w-56"
              />
            ))}
          </div>
        </section>
      )}

      {/* Latest */}
      <section aria-label={t("home.freshAds")}>
        <SectionHeading
          title={t("home.freshAds")}
          meta={
            latest.data
              ? t("home.adsCount", { count: latest.data.pages[0]?.total ?? 0 })
              : undefined
          }
        />

        {latest.isLoading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: 10 }).map((_, i) => (
              <ListingCardSkeleton key={i} />
            ))}
          </div>
        ) : latestItems.length === 0 ? (
          <EmptyState />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {latestItems.map((l, i) => (
                <div
                  key={l.id}
                  data-reveal
                  style={{ ["--reveal-delay" as string]: `${(i % 10) * 40}ms` }}
                >
                  <ListingCard listing={l} />
                </div>
              ))}
            </div>
            {latest.hasNextPage && (
              <div className="mt-8 flex justify-center">
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => latest.fetchNextPage()}
                  disabled={latest.isFetchingNextPage}
                  className="group rounded-full px-7"
                >
                  {latest.isFetchingNextPage
                    ? t("common.loading")
                    : t("common.loadMore")}
                  <ChevronRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 rtl:rotate-180" />
                </Button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}

/* Shared section header: title left, meta or action right. */
function SectionHeading({
  title,
  meta,
  action,
  onAction,
}: {
  title: string;
  meta?: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <h2 className="text-lg font-bold sm:text-xl">
        <span className="relative inline-block">
          {title}
          <span
            aria-hidden="true"
            className="absolute -bottom-1 start-0 h-[3px] w-8 rounded-full bg-brand-gradient"
          />
        </span>
      </h2>
      {action && onAction ? (
        <Button
          variant="ghost"
          size="sm"
          className="group -me-2 text-primary hover:bg-primary/10"
          onClick={onAction}
        >
          {action}
          <ChevronRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 rtl:rotate-180" />
        </Button>
      ) : meta ? (
        <span className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
          {meta}
        </span>
      ) : null}
    </div>
  );
}

function EmptyState() {
  const t = useT();
  return (
    <div className="grid place-items-center rounded-2xl border border-dashed border-border bg-card/60 py-16 text-center">
      <p className="text-sm font-semibold">{t("home.empty")}</p>
      <p className="mt-1 text-sm text-muted-foreground">{t("home.emptyHint")}</p>
    </div>
  );
}
