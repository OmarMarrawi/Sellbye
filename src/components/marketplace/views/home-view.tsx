"use client";

import { useMemo } from "react";
import { ChevronRight, MapPin } from "lucide-react";
import { useAppStore } from "@/store/app-store";
import { useT, useCategoryName } from "@/hooks/use-i18n";
import {
  useCategories,
  useListings,
  type ListingsFilters,
} from "@/hooks/use-marketplace";
import { ListingCard, ListingCardSkeleton } from "../listing-card";
import { categoryIcon } from "@/lib/icons";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const TILE_STYLES: Record<string, string> = {
  electronics: "bg-amber-100 text-amber-700",
  computers: "bg-teal-100 text-teal-700",
  vehicles: "bg-rose-100 text-rose-700",
  bicycles: "bg-emerald-100 text-emerald-700",
  furniture: "bg-orange-100 text-orange-700",
  home: "bg-lime-100 text-lime-700",
  fashion: "bg-violet-100 text-violet-700",
  music: "bg-fuchsia-100 text-fuchsia-700",
  baby: "bg-rose-100 text-rose-700",
  sports: "bg-stone-200 text-stone-700",
  pets: "bg-red-100 text-red-700",
  free: "bg-green-100 text-green-700",
};

export function HomeView() {
  const { userId, location, locationCountry, navigate } = useAppStore();
  const t = useT();
  const categoryName = useCategoryName();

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

  const place = location
    ? locationCountry
      ? `${location}, ${locationCountry}`
      : location
    : locationCountry ?? "";

  return (
    <div className="mx-auto w-full max-w-7xl px-3 py-5 sm:px-4 sm:py-6">
      {/* Hero */}
      <section className="mb-6">
        <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">
          {t("home.heroTitle")}
        </h1>
        <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
          <MapPin className="size-4 shrink-0 text-primary" />
          {location ? (
            <span>{t("home.browsingNear", { place })}</span>
          ) : locationCountry ? (
            <span>{t("home.browsingIn", { place })}</span>
          ) : (
            t("home.browsingWorldwide")
          )}
        </p>
      </section>

      {/* Categories */}
      <section aria-label={t("home.categories")} className="mb-8">
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-12">
          {categoriesLoading
            ? Array.from({ length: 12 }).map((_, i) => (
                <Skeleton key={i} className="h-20 rounded-xl" />
              ))
            : (categories ?? []).map((c) => {
                const Icon = categoryIcon(c.icon);
                return (
                  <button
                    key={c.slug}
                    onClick={() => navigate({ view: "search", categorySlug: c.slug })}
                    className="group flex flex-col items-center gap-1.5 rounded-xl border bg-card p-2.5 transition hover:border-primary/40 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span
                      className={cn(
                        "grid size-9 place-items-center rounded-full transition group-hover:scale-110",
                        TILE_STYLES[c.slug] ?? "bg-muted text-foreground",
                      )}
                    >
                      <Icon className="size-4.5" />
                    </span>
                    <span className="text-center text-[11px] font-medium leading-tight">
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
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold">{t("home.topPicks")}</h2>
            <Button
              variant="ghost"
              size="sm"
              className="text-primary"
              onClick={() => navigate({ view: "search" })}
            >
              {t("common.seeAll")} <ChevronRight className="size-4 rtl:rotate-180" />
            </Button>
          </div>
          <div className="-mx-3 flex snap-x gap-3 overflow-x-auto px-3 pb-2 scrollbar-slim sm:mx-0 sm:px-0">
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
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold">{t("home.freshAds")}</h2>
          <span className="text-xs text-muted-foreground">
            {latest.data
              ? t("home.adsCount", { count: latest.data.pages[0]?.total ?? 0 })
              : ""}
          </span>
        </div>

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
              {latestItems.map((l) => (
                <ListingCard key={l.id} listing={l} />
              ))}
            </div>
            {latest.hasNextPage && (
              <div className="mt-6 flex justify-center">
                <Button
                  variant="outline"
                  onClick={() => latest.fetchNextPage()}
                  disabled={latest.isFetchingNextPage}
                  className="rounded-full px-6"
                >
                  {latest.isFetchingNextPage
                    ? t("common.loading")
                    : t("common.loadMore")}
                </Button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}

function EmptyState() {
  const t = useT();
  return (
    <div className="grid place-items-center rounded-xl border border-dashed bg-card py-16 text-center">
      <p className="text-sm font-medium">{t("home.empty")}</p>
      <p className="mt-1 text-sm text-muted-foreground">{t("home.emptyHint")}</p>
    </div>
  );
}
