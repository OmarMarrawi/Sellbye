"use client";

import { useMemo, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { useAppStore } from "@/store/app-store";
import {
  useCategories,
  useListings,
  type ListingsFilters,
} from "@/hooks/use-marketplace";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { ListingCard, ListingCardSkeleton } from "../listing-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Checkbox } from "@/components/ui/checkbox";
import { CategoryTreePicker } from "../category-tree-picker";
import type { SortOption } from "@/lib/types";
import { cn } from "@/lib/utils";
import { SearchX } from "lucide-react";
import {
  useT,
  useCategoryName,
  useCategoryOptions,
  useConditionLabel,
  type TKey,
} from "@/hooks/use-i18n";

const CONDITIONS = ["new", "like_new", "good", "used"] as const;
const SORT_KEYS: { value: SortOption; key: TKey }[] = [
  { value: "newest", key: "search.sort.newest" },
  { value: "price_asc", key: "search.sort.priceAsc" },
  { value: "price_desc", key: "search.sort.priceDesc" },
  { value: "popular", key: "search.sort.popular" },
];

export function SearchView() {
  const { userId, location, locationCountry, searchQuery: rawQuery, route } = useAppStore();
  const { data: categories } = useCategories();
  const t = useT();
  const categoryName = useCategoryName();
  const treeOptions = useCategoryOptions(categories);
  const conditionLabel = useConditionLabel();
  // Live search: 120 ms is short enough to feel instant while still
  // batching keystrokes into one request.
  const searchQuery = useDebouncedValue(rawQuery, 120);

  const [categorySlug, setCategorySlug] = useState(route.categorySlug ?? "");
  const [conditions, setConditions] = useState<string[]>([]);
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");
  const [sort, setSort] = useState<SortOption>("newest");

  const filters = useMemo<ListingsFilters>(() => {
    const parseNum = (v: string) => {
      const n = Number(v);
      return v !== "" && !Number.isNaN(n) ? n : undefined;
    };
    return {
      status: "active",
      q: searchQuery || undefined,
      categorySlug: categorySlug || undefined,
      conditions: conditions.length ? conditions : undefined,
      min: parseNum(min),
      max: parseNum(max),
      location: location ?? undefined,
      country: locationCountry ?? undefined,
      sort,
      pageSize: 24,
    };
  }, [searchQuery, categorySlug, conditions, min, max, location, locationCountry, sort]);

  const results = useListings(filters, userId);
  const items = (results.data?.pages ?? []).flatMap((p) => p.items);
  const total = results.data?.pages[0]?.total ?? 0;

  const activeFilterCount =
    (categorySlug ? 1 : 0) + conditions.length + (min ? 1 : 0) + (max ? 1 : 0);

  const clearAll = () => {
    setCategorySlug("");
    setConditions([]);
    setMin("");
    setMax("");
    setSort("newest");
  };

  const categoryOptions = [
    { value: "all", name: t("search.allCategories"), count: 0, depth: 1 },
    ...treeOptions.map((o) => ({
      value: o.value,
      name: categoryName(o.node.slug, o.node.name, o.node.names),
      count: o.node.count,
      depth: o.depth,
    })),
  ];

  const filterPanel = (
    <div className="space-y-5">
      <div className="space-y-2">
        <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {t("search.category")}
        </Label>
        <CategoryTreePicker
          categories={categories}
          value={categorySlug}
          onSelect={setCategorySlug}
          placeholder={t("search.allCategories")}
          allowAll
          allLabel={t("search.allCategories")}
          showCounts
          expandLabel={t("tree.expand")}
          collapseLabel={t("tree.collapse")}
          hint={t("tree.hint")}
        />
      </div>

      <div className="space-y-2">
        <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {t("search.condition")}
        </Label>
        <div className="space-y-1.5">
          {CONDITIONS.map((c) => (
            <label
              key={c}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-1 py-1 text-sm hover:bg-muted"
            >
              <Checkbox
                checked={conditions.includes(c)}
                onCheckedChange={(checked) =>
                  setConditions((prev) =>
                    checked ? [...prev, c] : prev.filter((x) => x !== c),
                  )
                }
              />
              {conditionLabel(c)}
            </label>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {t("search.priceRange")}
        </Label>
        <div className="flex items-center gap-2">
          <Input
            type="number"
            min={0}
            placeholder={t("search.min")}
            value={min}
            onChange={(e) => setMin(e.target.value)}
            className="rounded-lg"
            aria-label={t("search.min")}
          />
          <span className="text-muted-foreground">-</span>
          <Input
            type="number"
            min={0}
            placeholder={t("search.max")}
            value={max}
            onChange={(e) => setMax(e.target.value)}
            className="rounded-lg"
            aria-label={t("search.max")}
          />
        </div>
      </div>

      {activeFilterCount > 0 && (
        <Button variant="ghost" size="sm" onClick={clearAll} className="w-full text-primary">
          <X className="size-4" /> {t("search.clearFilters")}
        </Button>
      )}
    </div>
  );

  return (
    <div className="mx-auto w-full max-w-7xl px-3 py-5 sm:px-4 sm:py-6">
      <div className="flex gap-6">
        {/* Desktop filters */}
        <aside className="hidden w-64 shrink-0 md:block">
          <div className="sticky top-20 rounded-xl border bg-card p-4">
            <p className="mb-4 flex items-center gap-2 text-sm font-bold">
              <SlidersHorizontal className="size-4 text-primary" /> {t("search.filters")}
            </p>
            {filterPanel}
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          {/* Result header */}
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <div className="me-auto">
              <h1 className="text-lg font-bold">
                {searchQuery ? `"${searchQuery}"` : t("search.allAds")}
              </h1>
              <p className="text-sm text-muted-foreground">
                {results.isLoading
                  ? t("search.searching")
                  : t("search.results", { count: total })}
                {location
                  ? ` ${t("search.inCity", { place: location })}`
                  : locationCountry
                    ? ` ${t("search.inCity", { place: locationCountry })}`
                    : ` ${t("search.worldwideSuffix")}`}
              </p>
            </div>

            {/* Mobile filter sheet */}
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" size="sm" className="rounded-full md:hidden">
                  <SlidersHorizontal className="size-4" /> {t("search.filters")}
                  {activeFilterCount > 0 && (
                    <span className="grid size-5 place-items-center rounded-full bg-primary text-[10px] font-bold text-white">
                      {activeFilterCount}
                    </span>
                  )}
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-80 overflow-y-auto">
                <SheetHeader>
                  <SheetTitle>{t("search.filters")}</SheetTitle>
                </SheetHeader>
                <div className="px-4 pb-6">{filterPanel}</div>
              </SheetContent>
            </Sheet>

            <Select value={sort} onValueChange={(v) => setSort(v as SortOption)}>
              <SelectTrigger className="h-9 w-40 rounded-full text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SORT_KEYS.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {t(s.key)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Active query chips */}
          <div className="mb-4 flex flex-wrap gap-2">
            {searchQuery && (
              <Chip label={`"${searchQuery}"`} onClear={() => useAppStore.getState().setSearchQuery("")} />
            )}
            {categorySlug && (
              <Chip
                label={categoryOptions.find((c) => c.value === categorySlug)?.name ?? categorySlug}
                onClear={() => setCategorySlug("")}
              />
            )}
            {location && (
              <Chip label={location} onClear={() => useAppStore.getState().setLocation(null)} />
            )}
          </div>

          {/* Results */}
          {results.isLoading ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <ListingCardSkeleton key={i} />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="grid place-items-center rounded-xl border border-dashed bg-card py-20 text-center">
              <SearchX className="mb-3 size-10 text-muted-foreground" />
              <p className="font-semibold">{t("search.noResults")}</p>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                {t("search.noResultsHint")}
              </p>
              <Button variant="outline" className="mt-4 rounded-full" onClick={clearAll}>
                {t("search.resetFilters")}
              </Button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                {items.map((l) => (
                  <ListingCard key={l.id} listing={l} />
                ))}
              </div>
              {results.hasNextPage && (
                <div className="mt-6 flex justify-center">
                  <Button
                    variant="outline"
                    className="rounded-full px-6"
                    onClick={() => results.fetchNextPage()}
                    disabled={results.isFetchingNextPage}
                  >
                    {results.isFetchingNextPage ? t("common.loading") : t("common.loadMore")}
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Chip({ label, onClear }: { label: string; onClear: () => void }) {
  const t = useT();
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary",
      )}
    >
      {label}
      <button onClick={onClear} aria-label={t("search.removeFilter", { label })} className="rounded-full p-0.5 hover:bg-primary/20">
        <X className="size-3" />
      </button>
    </span>
  );
}
