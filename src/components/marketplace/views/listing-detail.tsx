"use client";

import { useEffect, useRef, useState } from "react";
import {
  BadgeCheck,
  ChevronLeft,
  Eye,
  Heart,
  ImageIcon,
  MapPin,
  MessageCircle,
  Share2,
  ShieldCheck,
  Truck,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/app-store";
import {
  useCountView,
  useListing,
  useStartConversation,
  useToggleFavorite,
} from "@/hooks/use-marketplace";
import { useT, useCategoryName, useConditionLabel } from "@/hooks/use-i18n";
import { displayPrice } from "@/lib/currency";
import { avatarColor, formatViews, initials, timeAgo } from "@/lib/format";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { ListingCard } from "../listing-card";
import { cn } from "@/lib/utils";
import type { Lang } from "@/lib/i18n";

export function ListingDetail({ listingId }: { listingId?: string }) {
  const { userId, currency, userName, language, navigate } = useAppStore();
  const t = useT();
  const categoryName = useCategoryName();
  const conditionLabel = useConditionLabel();
  const { data, isLoading, isError } = useListing(listingId, userId);
  const countView = useCountView();
  const toggleFavorite = useToggleFavorite(userId);
  const startConversation = useStartConversation();
  const [selectedImage, setSelectedImage] = useState(0);
  const countedRef = useRef<string | null>(null);
  const [prevListingId, setPrevListingId] = useState(listingId);
  if (listingId !== prevListingId) {
    // Reset the gallery selection when navigating to another ad.
    setPrevListingId(listingId);
    setSelectedImage(0);
  }

  useEffect(() => {
    if (listingId && countedRef.current !== listingId) {
      countedRef.current = listingId;
      countView.mutate(listingId);
    }
  }, [listingId]);

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-7xl space-y-4 px-3 py-5 sm:px-4 sm:py-6">
        <Skeleton className="h-8 w-40" />
        <div className="grid gap-6 md:grid-cols-[1fr_360px]">
          <div className="space-y-4">
            <Skeleton className="aspect-[4/3] w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
          <div className="space-y-4">
            <Skeleton className="h-40 w-full rounded-xl" />
            <Skeleton className="h-32 w-full rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-20 text-center">
        <p className="font-semibold">{t("detail.unavailable")}</p>
        <Button variant="outline" className="mt-4 rounded-full" onClick={() => navigate({ view: "home" })}>
          {t("detail.backHome")}
        </Button>
      </div>
    );
  }

  const { listing, similar } = data;
  const isOwn = listing.seller.id === userId;
  const price =
    listing.priceType === "free"
      ? t("card.free")
      : listing.priceType === "swap"
        ? t("card.swap")
        : displayPrice(listing.price, listing.currency, listing.priceType, currency);

  const openChat = async () => {
    if (!userId) return;
    try {
      const res = await startConversation.mutateAsync({
        listingId: listing.id,
        buyerId: userId,
      });
      navigate({ view: "chats", conversationId: res.conversationId });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("detail.chatFailed"));
    }
  };

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success(t("detail.linkCopied"));
    } catch {
      toast.error(t("detail.copyFailed"));
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-3 py-4 sm:px-4 sm:py-6">
      <button
        onClick={() => navigate({ view: "search" })}
        className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground transition hover:text-foreground"
      >
        <ChevronLeft className="size-4 rtl:rotate-180" /> {t("detail.backToResults")}
      </button>

      {listing.status === "sold" && (
        <div className="mb-4 rounded-xl bg-amber-100 px-4 py-3 text-sm font-medium text-amber-900">
          {t("detail.soldBanner")}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        {/* Left: gallery + description */}
        <div className="min-w-0 space-y-5">
          <div className="overflow-hidden rounded-xl border bg-card">
            <div className="relative aspect-[4/3] bg-muted">
              {listing.images[selectedImage] ? (
                <img
                  src={listing.images[selectedImage]}
                  alt={listing.title}
                  className="size-full object-cover"
                />
              ) : (
                <div className="grid size-full place-items-center text-muted-foreground">
                  <ImageIcon className="size-12" />
                </div>
              )}
            </div>
            {listing.images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto p-2 scrollbar-slim">
                {listing.images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setSelectedImage(i)}
                    className={cn(
                      "size-16 shrink-0 overflow-hidden rounded-lg border-2 transition",
                      i === selectedImage ? "border-primary" : "border-transparent opacity-70 hover:opacity-100",
                    )}
                    aria-label={t("detail.photoAria", { n: i + 1 })}
                  >
                    <img src={img} alt="" className="size-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details */}
          <div className="rounded-xl border bg-card p-4 sm:p-5">
            <h1 className="text-xl font-bold leading-snug sm:text-2xl">{listing.title}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-muted px-2.5 py-1 font-medium">
                {conditionLabel(listing.condition)}
              </span>
              {listing.delivery && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 font-medium text-emerald-800">
                  <Truck className="size-3.5" /> {t("detail.shippingPossible")}
                </span>
              )}
              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1">
                <Eye className="size-3.5" /> {t("common.viewsCount", { count: formatViews(listing.views) })}
              </span>
              <span className="rounded-full bg-muted px-2.5 py-1">
                {categoryName(listing.category.slug, listing.category.name)}
              </span>
            </div>
            <Separator className="my-4" />
            <p className="whitespace-pre-line text-sm leading-6 text-foreground/90">
              {listing.description}
            </p>
            <Separator className="my-4" />
            <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              <Detail label={t("detail.condition")} value={conditionLabel(listing.condition)} />
              <Detail label={t("detail.pricing")} value={t(`pricetype.${listing.priceType}`)} />
              <Detail label={t("detail.posted")} value={timeAgo(listing.createdAt, language as Lang)} />
              <Detail label={t("detail.adId")} value={listing.id.slice(-8).toUpperCase()} />
            </dl>
            <p className="mt-4 flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPin className="size-4 shrink-0 text-primary" />
              {listing.city}, {listing.country}
            </p>
          </div>
        </div>

        {/* Right: price + seller */}
        <div className="space-y-4">
          <div className="rounded-xl border bg-card p-5">
            <p className="text-3xl font-extrabold tracking-tight">{price}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {listing.priceType === "fixed"
                ? t("detail.fixedPrice")
                : listing.priceType === "negotiable"
                  ? t("detail.negotiableHint")
                  : listing.priceType === "free"
                    ? t("detail.givenFree")
                    : t("detail.acceptsSwaps")}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button
                className="col-span-2 h-11 rounded-full font-semibold"
                disabled={isOwn || startConversation.isPending}
                onClick={openChat}
              >
                <MessageCircle className="size-4.5" />
                {isOwn ? t("detail.yourAd") : t("detail.chatWithSeller")}
              </Button>
              <Button
                variant="outline"
                className="rounded-full"
                onClick={() => {
                  if (!userId || isOwn) return;
                  toggleFavorite.mutate({ listingId: listing.id });
                }}
              >
                <Heart
                  className={cn(
                    "size-4.5",
                    listing.isFavorite && "fill-rose-500 text-rose-500",
                  )}
                />
                {listing.isFavorite ? t("detail.saved") : t("detail.save")}
              </Button>
              <Button variant="outline" className="rounded-full" onClick={share}>
                <Share2 className="size-4.5" /> {t("detail.share")}
              </Button>
            </div>
            {!userId && (
              <p className="mt-2 text-center text-xs text-muted-foreground">
                {t("detail.loadingSession")}
              </p>
            )}
          </div>

          {/* Seller */}
          <div className="rounded-xl border bg-card p-5">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t("detail.seller")}
            </p>
            <div className="flex items-center gap-3">
              <Avatar className="size-12">
                <AvatarFallback
                  className={cn("font-bold text-white", avatarColor(listing.seller.name))}
                >
                  {initials(listing.seller.name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="flex items-center gap-1 truncate font-semibold">
                  {listing.seller.name}
                  {!listing.seller.isDemoSeller && (
                    <BadgeCheck className="size-4 shrink-0 text-primary" />
                  )}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t("detail.memberSince", {
                    year: new Date(listing.seller.createdAt).getFullYear(),
                    city: listing.seller.city,
                  })}
                </p>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
              <Zap className="size-3.5" />
              {listing.seller.isDemoSeller
                ? t("detail.repliesFast")
                : t("detail.activeSeller")}
            </div>
          </div>

          {/* Safety */}
          <div className="rounded-xl border bg-card p-5">
            <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
              <ShieldCheck className="size-4 text-primary" /> {t("detail.safetyTips")}
            </p>
            <ul className="list-disc space-y-1.5 ps-4 text-xs leading-5 text-muted-foreground">
              <li>{t("detail.safety1")}</li>
              <li>{t("detail.safety2")}</li>
              <li>{t("detail.safety3")}</li>
              <li>{t("detail.safety4")}</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Similar */}
      {similar.length > 0 && (
        <section className="mt-10" aria-label={t("detail.similarAds")}>
          <h2 className="mb-3 text-lg font-bold">
            {t("detail.moreIn", { category: categoryName(listing.category.slug, listing.category.name) })}
          </h2>
          <div className="-mx-3 flex snap-x gap-3 overflow-x-auto px-3 pb-2 scrollbar-slim sm:mx-0 sm:px-0">
            {similar.map((l) => (
              <ListingCard key={l.id} listing={l} className="w-48 shrink-0 snap-start sm:w-52" />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-2 sm:block">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
