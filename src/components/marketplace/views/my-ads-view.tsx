"use client";

import { useMemo } from "react";
import {
  Eye,
  PackageOpen,
  Pencil,
  RotateCcw,
  Tag,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAppStore } from "@/store/app-store";
import {
  useDeleteListing,
  useListings,
  useSetListingStatus,
} from "@/hooks/use-marketplace";
import { displayPrice } from "@/lib/currency";
import { formatViews, timeAgo } from "@/lib/format";
import { ListingCardSkeleton } from "../listing-card";
import { useT } from "@/hooks/use-i18n";
import { placeLabel } from "@/lib/place-names";
import type { Lang } from "@/lib/i18n";

export function MyAdsView() {
  const { userId, currency, language, navigate } = useAppStore();
  const t = useT();
  const setStatus = useSetListingStatus();
  const deleteListing = useDeleteListing();

  const filters = useMemo(
    () => ({ sellerId: userId ?? undefined, status: "all" as const, sort: "newest" as const, pageSize: 48 }),
    [userId],
  );
  const { data, isLoading } = useListings(filters, userId);
  const items = (data?.pages ?? []).flatMap((p) => p.items);

  const markSold = (id: string, active: boolean) => {
    if (!userId) return;
    setStatus.mutate(
      { id, userId, status: active ? "sold" : "active" },
      {
        onSuccess: () =>
          toast.success(active ? t("myads.toast.sold") : t("myads.toast.active")),
        onError: () => toast.error(t("myads.toast.updateError")),
      },
    );
  };

  const remove = (id: string) => {
    if (!userId) return;
    deleteListing.mutate(
      { id, userId },
      {
        onSuccess: () => toast.success(t("myads.toast.deleted")),
        onError: () => toast.error(t("myads.toast.deleteError")),
      },
    );
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-3 py-5 sm:px-4 sm:py-6">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">{t("myads.title")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("myads.subtitle")}
          </p>
        </div>
        <Button className="hidden rounded-full sm:inline-flex" onClick={() => navigate({ view: "post" })}>
          <Tag className="size-4" /> {t("myads.newAd")}
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <ListingCardSkeleton key={i} className="h-24" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="grid place-items-center rounded-xl border border-dashed bg-card py-20 text-center">
          <PackageOpen className="mb-3 size-10 text-muted-foreground" />
          <p className="font-semibold">{t("myads.emptyTitle")}</p>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            {t("myads.emptyHint")}
          </p>
          <Button className="mt-4 rounded-full" onClick={() => navigate({ view: "post" })}>
            {t("myads.firstAd")}
          </Button>
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((l) => (
            <li
              key={l.id}
              className="flex items-center gap-3 rounded-xl border bg-card p-3 transition hover:shadow-sm sm:gap-4"
            >
              <button
                onClick={() => navigate({ view: "detail", listingId: l.id })}
                className="size-16 shrink-0 overflow-hidden rounded-lg bg-muted sm:size-20"
                aria-label={t("myads.openAria", { title: l.title })}
              >
                {l.images[0] ? (
                  <img src={l.images[0]} alt="" className="size-full object-cover" />
                ) : null}
              </button>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    className={
                      l.status === "active"
                        ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-100"
                        : "bg-zinc-200 text-zinc-700 hover:bg-zinc-200"
                    }
                  >
                    {l.status === "active" ? t("myads.active") : t("card.sold")}
                  </Badge>
                  <span className="text-sm font-bold">
                    {l.priceType === "free"
                      ? t("card.free")
                      : l.priceType === "swap"
                        ? t("card.swap")
                        : displayPrice(l.price, l.currency, l.priceType, currency)}
                  </span>
                </div>
                <button
                  onClick={() => navigate({ view: "detail", listingId: l.id })}
                  className="mt-0.5 block w-full truncate text-start text-sm font-medium hover:underline sm:text-base"
                >
                  {l.title}
                </button>
                <p className="mt-0.5 flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Eye className="size-3.5" /> {t("common.viewsCount", { count: formatViews(l.views) })}
                  </span>
                  <span>{timeAgo(l.createdAt, language as Lang)}</span>
                  <span className="hidden sm:inline">
                    {placeLabel(l.city, l.country, language)}
                  </span>
                </p>
              </div>

              <div className="flex shrink-0 flex-col gap-1.5 sm:flex-row">
                {l.status === "active" ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full"
                    onClick={() => markSold(l.id, true)}
                    disabled={setStatus.isPending}
                  >
                    <Tag className="size-3.5" /> {t("card.sold")}
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full"
                    onClick={() => markSold(l.id, false)}
                    disabled={setStatus.isPending}
                  >
                    <RotateCcw className="size-3.5" /> {t("myads.activate")}
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                  onClick={() => navigate({ view: "post", editListingId: l.id })}
                >
                  <Pencil className="size-3.5" />
                  <span className="hidden sm:inline">{t("myads.edit")}</span>
                  <span className="sr-only sm:hidden">{t("myads.editAria")}</span>
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" />
                      <span className="sr-only">{t("myads.deleteAria")}</span>
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>{t("myads.deleteTitle")}</AlertDialogTitle>
                      <AlertDialogDescription>
                        {t("myads.deleteDesc", { title: l.title })}
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>{t("myads.keep")}</AlertDialogCancel>
                      <AlertDialogAction
                        className="bg-destructive text-white hover:bg-destructive/90"
                        onClick={() => remove(l.id)}
                      >
                        {t("myads.delete")}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
