"use client";

import { Heart } from "lucide-react";
import { useAppStore } from "@/store/app-store";
import { useFavorites } from "@/hooks/use-marketplace";
import { ListingCard, ListingCardSkeleton } from "../listing-card";
import { Button } from "@/components/ui/button";
import { useT } from "@/hooks/use-i18n";

export function FavoritesView() {
  const { userId, navigate } = useAppStore();
  const t = useT();
  const { data: favorites, isLoading } = useFavorites(userId);

  return (
    <div className="mx-auto w-full max-w-7xl px-3 py-5 sm:px-4 sm:py-6">
      <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">{t("favorites.title")}</h1>
      <p className="mb-5 mt-1 text-sm text-muted-foreground">
        {t("favorites.subtitle")}
      </p>

      {isLoading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <ListingCardSkeleton key={i} />
          ))}
        </div>
      ) : (favorites ?? []).length === 0 ? (
        <div className="grid place-items-center rounded-xl border border-dashed bg-card py-20 text-center">
          <Heart className="mb-3 size-10 text-muted-foreground" />
          <p className="font-semibold">{t("favorites.emptyTitle")}</p>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            {t("favorites.emptyHint")}
          </p>
          <Button className="mt-4 rounded-full" onClick={() => navigate({ view: "home" })}>
            {t("favorites.discover")}
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {(favorites ?? []).map((l) => (
            <ListingCard key={l.id} listing={l} />
          ))}
        </div>
      )}
    </div>
  );
}
