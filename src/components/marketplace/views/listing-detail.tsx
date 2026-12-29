"use client";

import { useEffect, useRef, useState } from "react";
import {
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Eye,
  Heart,
  ImageIcon,
  MapPin,
  MessageCircle,
  Share2,
  ShieldCheck,
  Sparkles,
  Truck,
  X,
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
import { placeLabel } from "@/lib/place-names";
import { displayPrice } from "@/lib/currency";
import { avatarColor, formatViews, initials, timeAgo } from "@/lib/format";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { ListingCard } from "../listing-card";
import { useScrollReveal } from "../use-reveal";
import { cn } from "@/lib/utils";
import type { Lang } from "@/lib/i18n";

/**
 * Listing detail
 * ---------------------------------------------------------------------------
 * Same design language as the home screen:
 *  • gallery as the hero surface — large radius, brand ring, crossfade between
 *    photos, thumbnails that lift when active
 *  • a sticky glass action panel so price + "chat with seller" are reachable
 *    at any scroll position
 *  • chips, definition list and seller card on the same elevation scale
 *  • section + card reveals staggered exactly like the feed
 */
export function ListingDetail({ listingId }: { listingId?: string }) {
  const { userId, currency, language, navigate } = useAppStore();
  const t = useT();
  const categoryName = useCategoryName();
  const conditionLabel = useConditionLabel();
  const { data, isLoading, isError } = useListing(listingId, userId);
  const countView = useCountView();
  const toggleFavorite = useToggleFavorite(userId);
  const startConversation = useStartConversation();
  const [selectedImage, setSelectedImage] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const [heartPopped, setHeartPopped] = useState(false);
  const countedRef = useRef<string | null>(null);
  const revealRootRef = useRef<HTMLDivElement>(null);
  const touchX = useRef<number | null>(null);
  const [prevListingId, setPrevListingId] = useState(listingId);
  const [imageCount, setImageCount] = useState(0);
  if (listingId !== prevListingId) {
    // Reset the gallery selection when navigating to another ad.
    setPrevListingId(listingId);
    setSelectedImage(0);
    setLightbox(false);
    setImageCount(0);
  }
  useScrollReveal(listingId, revealRootRef);

  /* Bildanzahl fuer den Keyboard-Effekt, ohne von `listing` abzuhaengen. */
  /* Keyboard while the photo viewer is open: arrows page, Escape closes.
     Declared up here with the other hooks so the hook order never changes. */
  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(false);
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        const total = imageCount;
        const delta = e.key === "ArrowLeft" ? -1 : 1;
        setSelectedImage((prev) => {
          const next = prev + delta;
          if (next < 0 || next >= total) return prev;
          return next;
        });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox, imageCount]);

  useEffect(() => {
    if (listingId && countedRef.current !== listingId) {
      countedRef.current = listingId;
      countView.mutate(listingId);
    }
  }, [listingId]);

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-7xl space-y-4 px-3 py-5 sm:px-4 sm:py-6">
        <Skeleton className="h-8 w-40 rounded-full skeleton-shimmer" />
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-4">
            <Skeleton className="aspect-[4/3] w-full rounded-3xl skeleton-shimmer" />
            <Skeleton className="h-28 w-full rounded-2xl skeleton-shimmer" />
          </div>
          <div className="space-y-4">
            <Skeleton className="h-44 w-full rounded-2xl skeleton-shimmer" />
            <Skeleton className="h-32 w-full rounded-2xl skeleton-shimmer" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="mx-auto grid w-full max-w-7xl place-items-center px-4 py-24 text-center">
        <div className="rounded-3xl border border-border/60 bg-card px-8 py-10 shadow-[var(--shadow-2)]">
          <ImageIcon className="mx-auto mb-3 size-9 text-muted-foreground/60" />
          <p className="font-semibold">{t("detail.unavailable")}</p>
          <Button className="mt-5 rounded-full" onClick={() => navigate({ view: "home" })}>
            {t("detail.backHome")}
          </Button>
        </div>
      </div>
    );
  }

  const { listing, similar } = data;
  /* Bildanzahl fuer Tastatur/Wischen: bei jedem Listing-Render nachziehen. */
  if (imageCount !== listing.images.length) setImageCount(listing.images.length);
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

  const saveToggle = () => {
    if (!userId || isOwn) return;
    setHeartPopped(true);
    window.setTimeout(() => setHeartPopped(false), 440);
    toggleFavorite.mutate({ listingId: listing.id });
  };

  const step = (delta: number) => {
    const next = selectedImage + delta;
    if (next < 0 || next >= listing.images.length) return;
    setSelectedImage(next);
  };

  return (
    <div ref={revealRootRef} className="mx-auto w-full max-w-7xl px-3 py-4 sm:px-4 sm:py-6">
      <button
        onClick={() => navigate({ view: "search" })}
        className="group mb-3 inline-flex items-center gap-1.5 rounded-full bg-muted/70 px-3 py-1.5 text-sm font-semibold text-muted-foreground transition-all duration-200 hover:bg-primary/10 hover:text-primary"
      >
        <ChevronLeft className="size-4 transition-transform duration-200 group-hover:-translate-x-0.5 rtl:rotate-180 rtl:group-hover:translate-x-0.5" />
        {t("detail.backToResults")}
      </button>

      {listing.status === "sold" && (
        <div className="mb-4 flex items-center gap-2 rounded-2xl border border-[var(--highlight)]/50 bg-[var(--highlight)]/15 px-4 py-3 text-sm font-semibold text-[oklch(0.35_0.08_70)] dark:text-[var(--highlight)]">
          <Sparkles className="size-4 shrink-0" />
          {t("detail.soldBanner")}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_370px]">
        {/* ---------------------------- left column ---------------------------- */}
        <div className="min-w-0 space-y-5">
          {/* Gallery */}
          <div
            data-reveal
            className="group/gallery overflow-hidden rounded-3xl border border-border/60 bg-card shadow-[var(--shadow-2)]"
          >
            <div className="relative aspect-[4/3] overflow-hidden bg-muted">
              {/* Tap on the photo opens the full-screen viewer. The thumbnail
                  strip and the arrows stay separate controls. */}
              <button
                type="button"
                onClick={() => listing.images.length > 0 && setLightbox(true)}
                aria-label={t("detail.openPhoto")}
                className="absolute inset-0 z-10 cursor-zoom-in"
              />
              {listing.images.length > 0 ? (
                listing.images.map((img, i) => (
                  <img
                    key={img + i}
                    src={img}
                    alt={i === selectedImage ? listing.title : ""}
                    aria-hidden={i !== selectedImage}
                    className={cn(
                      "absolute inset-0 size-full object-cover transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
                      i === selectedImage ? "scale-100 opacity-100" : "scale-[1.03] opacity-0",
                    )}
                  />
                ))
              ) : (
                <div className="grid size-full place-items-center text-muted-foreground">
                  <ImageIcon className="size-12" />
                </div>
              )}

              {listing.featured && (
                <span className="absolute start-3 top-3 rounded-full bg-[var(--highlight)] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-[oklch(0.28_0.06_70)] shadow-sm">
                  {t("card.topAd")}
                </span>
              )}

              {listing.images.length > 1 && (
                <>
                  <button
                    onClick={() => step(-1)}
                    disabled={selectedImage === 0}
                    aria-label={t("detail.photoAria", { n: selectedImage })}
                    className="press absolute start-3 top-1/2 z-20 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-white/50 bg-background/70 text-foreground shadow-sm backdrop-blur-md transition-opacity disabled:pointer-events-none disabled:opacity-0 sm:opacity-0 sm:group-hover/gallery:opacity-100"
                  >
                    <ChevronLeft className="size-5 rtl:rotate-180" />
                  </button>
                  <button
                    onClick={() => step(1)}
                    disabled={selectedImage === listing.images.length - 1}
                    aria-label={t("detail.photoAria", { n: selectedImage + 2 })}
                    className="press absolute end-3 top-1/2 z-20 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-white/50 bg-background/70 text-foreground shadow-sm backdrop-blur-md transition-opacity disabled:pointer-events-none disabled:opacity-0 sm:opacity-0 sm:group-hover/gallery:opacity-100"
                  >
                    <ChevronRight className="size-5 rtl:rotate-180" />
                  </button>
                  <span className="glass absolute bottom-3 end-3 z-20 rounded-full px-2.5 py-1 text-[11px] font-bold text-foreground">
                    {selectedImage + 1} / {listing.images.length}
                  </span>
                </>
              )}
            </div>

            {listing.images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto p-2.5 scrollbar-slim">
                {listing.images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setSelectedImage(i)}
                    className={cn(
                      "relative size-16 shrink-0 overflow-hidden rounded-xl border-2 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]",
                      i === selectedImage
                        ? "border-primary shadow-[var(--shadow-brand)]"
                        : "border-transparent opacity-65 hover:-translate-y-0.5 hover:opacity-100",
                    )}
                    aria-label={t("detail.photoAria", { n: i + 1 })}
                    aria-current={i === selectedImage}
                  >
                    <img src={img} alt="" className="size-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Full-screen photo viewer. Swipe left/right on a phone, arrow
              keys on a keyboard, tap the dark area or the X to close. */}
          {lightbox && listing.images.length > 0 && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label={t("detail.photoViewer")}
              className="fixed inset-0 z-[60] flex touch-none select-none flex-col bg-black/95 backdrop-blur-sm"
              onClick={() => setLightbox(false)}
            >
              {/* Top bar: counter + close */}
              <div
                className="flex items-center justify-between p-3 text-white"
                onClick={(e) => e.stopPropagation()}
              >
                <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold tabular-nums">
                  {selectedImage + 1} / {listing.images.length}
                </span>
                <button
                  type="button"
                  onClick={() => setLightbox(false)}
                  aria-label={t("common.close")}
                  className="press grid size-10 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"
                >
                  <X className="size-5" />
                </button>
              </div>

              {/* Image stage: the photo sits at the top with a small margin,
                  everything below it stays tappable to close. */}
              <div
                className="relative flex flex-1 items-start justify-center overflow-hidden px-3 pb-4"
                onClick={() => setLightbox(false)}
                onTouchStart={(e) => {
                  touchX.current = e.touches[0]?.clientX ?? null;
                }}
                onTouchEnd={(e) => {
                  const start = touchX.current;
                  touchX.current = null;
                  if (start === null) return;
                  const dx = (e.changedTouches[0]?.clientX ?? start) - start;
                  if (Math.abs(dx) < 40) return;
                  step(dx < 0 ? 1 : -1);
                }}
              >
                <img
                  src={listing.images[selectedImage]}
                  alt={listing.title}
                  onClick={(e) => e.stopPropagation()}
                  className="max-h-full max-w-full rounded-lg object-contain shadow-[0_10px_50px_rgba(0,0,0,0.5)]"
                />
                {/* Pfeile immer sichtbar - auch ohne Hover und auch bei nur
                    einem Bild (dann ausgegraut), damit die Icons links und
                    rechts im Vollbild erkennbar sind. */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    step(-1);
                  }}
                  disabled={selectedImage === 0}
                  aria-label={t("detail.photoAria", { n: selectedImage })}
                  className="press absolute start-2 top-1/2 z-10 grid size-12 -translate-y-1/2 place-items-center rounded-full border border-white/40 bg-black/45 text-white shadow-lg backdrop-blur-md transition hover:bg-black/70 active:scale-95 disabled:pointer-events-none disabled:opacity-25 sm:start-4"
                >
                  <ChevronLeft className="size-7 rtl:rotate-180" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    step(1);
                  }}
                  disabled={selectedImage === listing.images.length - 1}
                  aria-label={t("detail.photoAria", { n: selectedImage + 2 })}
                  className="press absolute end-2 top-1/2 z-10 grid size-12 -translate-y-1/2 place-items-center rounded-full border border-white/40 bg-black/45 text-white shadow-lg backdrop-blur-md transition hover:bg-black/70 active:scale-95 disabled:pointer-events-none disabled:opacity-25 sm:end-4"
                >
                  <ChevronRight className="size-7 rtl:rotate-180" />
                </button>
              </div>

              {/* Thumbnail strip at the bottom */}
              {listing.images.length > 1 && (
                <div
                  className="flex gap-2 overflow-x-auto p-3 scrollbar-slim"
                  onClick={(e) => e.stopPropagation()}
                >
                  {listing.images.map((img, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setSelectedImage(i)}
                      aria-label={t("detail.photoAria", { n: i + 1 })}
                      className={cn(
                        "size-14 shrink-0 overflow-hidden rounded-lg border-2 transition-opacity",
                        i === selectedImage ? "border-white" : "border-transparent opacity-50",
                      )}
                    >
                      <img src={img} alt="" className="size-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Title + meta chips */}
          <div
            data-reveal
            className="rounded-2xl border border-border/60 bg-card p-4 shadow-[var(--shadow-1)] sm:p-6"
          >
            <h1 className="text-xl font-extrabold leading-snug tracking-[-0.02em] sm:text-2xl">
              {listing.title}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="rounded-full bg-secondary px-2.5 py-1 text-secondary-foreground">
                {conditionLabel(listing.condition)}
              </span>
              {listing.delivery && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--success)]/15 px-2.5 py-1 text-[oklch(0.4_0.1_160)] dark:text-[var(--success)]">
                  <Truck className="size-3.5" /> {t("detail.shippingPossible")}
                </span>
              )}
              <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-secondary-foreground">
                <Eye className="size-3.5" />
                {t("common.viewsCount", { count: formatViews(listing.views) })}
              </span>
              <span className="rounded-full bg-primary/10 px-2.5 py-1 text-primary">
                {categoryName(listing.category.slug, listing.category.name)}
              </span>
            </div>

            <p className="mt-4 flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
              <MapPin className="size-4 shrink-0 text-primary" />
              {placeLabel(listing.city, listing.country, language)}
            </p>

            <Separator className="my-5" />

            <p className="whitespace-pre-line text-[15px] leading-7 text-foreground/90">
              {listing.description}
            </p>

            <Separator className="my-5" />

            <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              <Detail label={t("detail.condition")} value={conditionLabel(listing.condition)} />
              <Detail label={t("detail.pricing")} value={t(`pricetype.${listing.priceType}`)} />
              <Detail label={t("detail.posted")} value={timeAgo(listing.createdAt, language as Lang)} />
              <Detail label={t("detail.adId")} value={listing.id.slice(-8).toUpperCase()} />
            </dl>
          </div>
        </div>

        {/* ---------------------------- right column --------------------------- */}
        <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          {/* Price + actions */}
          <div
            data-reveal
            className="ring-gradient relative overflow-hidden rounded-2xl border border-border/60 bg-card p-5 shadow-[var(--shadow-2)]"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -end-10 -top-10 size-32 rounded-full bg-brand-gradient opacity-10 blur-2xl"
            />
            <p className="relative text-4xl font-extrabold tracking-[-0.03em] text-brand-gradient">
              {price}
            </p>
            <p className="relative mt-1.5 text-xs font-medium text-muted-foreground">
              {listing.priceType === "fixed"
                ? t("detail.fixedPrice")
                : listing.priceType === "negotiable"
                  ? t("detail.negotiableHint")
                  : listing.priceType === "free"
                    ? t("detail.givenFree")
                    : t("detail.acceptsSwaps")}
            </p>

            <div className="relative mt-5 grid grid-cols-2 gap-2">
              <Button
                className="shine col-span-2 h-12 rounded-full text-[15px]"
                disabled={isOwn || startConversation.isPending}
                onClick={openChat}
              >
                <MessageCircle className="size-[18px]" />
                {isOwn ? t("detail.yourAd") : t("detail.chatWithSeller")}
              </Button>
              <Button
                variant="outline"
                className={cn("rounded-full", listing.isFavorite && "border-rose-300/70 bg-rose-50 dark:bg-rose-500/10")}
                onClick={saveToggle}
                disabled={isOwn}
                aria-pressed={listing.isFavorite}
              >
                <Heart
                  className={cn(
                    "size-[18px] transition-colors",
                    listing.isFavorite && "fill-rose-500 text-rose-500",
                    heartPopped && "animate-heart-pop",
                  )}
                />
                {listing.isFavorite ? t("detail.saved") : t("detail.save")}
              </Button>
              <Button variant="outline" className="rounded-full" onClick={share}>
                <Share2 className="size-[18px]" /> {t("detail.share")}
              </Button>
            </div>
            {!userId && (
              <p className="relative mt-2 text-center text-xs text-muted-foreground">
                {t("detail.loadingSession")}
              </p>
            )}
          </div>

          {/* Seller */}
          <div
            data-reveal
            className="rounded-2xl border border-border/60 bg-card p-5 shadow-[var(--shadow-1)]"
          >
            <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
              {t("detail.seller")}
            </p>
            <div className="flex items-center gap-3">
              <Avatar className="size-12 ring-2 ring-primary/20 ring-offset-2 ring-offset-card">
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
            <div className="mt-3.5 flex items-center gap-1.5 rounded-xl bg-[var(--success)]/12 px-3 py-2 text-xs font-semibold text-[oklch(0.4_0.1_160)] dark:text-[var(--success)]">
              <Zap className="size-3.5" />
              {listing.seller.isDemoSeller
                ? t("detail.repliesFast")
                : t("detail.activeSeller")}
            </div>
          </div>

          {/* Safety */}
          <div
            data-reveal
            className="rounded-2xl border border-border/60 bg-card p-5 shadow-[var(--shadow-1)]"
          >
            <p className="mb-2.5 flex items-center gap-1.5 text-sm font-bold">
              <ShieldCheck className="size-4 text-primary" /> {t("detail.safetyTips")}
            </p>
            <ul className="space-y-2 text-xs leading-5 text-muted-foreground">
              {[
                t("detail.safety1"),
                t("detail.safety2"),
                t("detail.safety3"),
                t("detail.safety4"),
              ].map((tip) => (
                <li key={tip} className="flex gap-2">
                  <span
                    aria-hidden="true"
                    className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand-gradient"
                  />
                  {tip}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Similar */}
      {similar.length > 0 && (
        <section className="mt-10" aria-label={t("detail.similarAds")}>
          <h2 className="mb-3 text-lg font-bold sm:text-xl">
            <span className="relative inline-block">
              {t("detail.moreIn", {
                category: categoryName(listing.category.slug, listing.category.name),
              })}
              <span
                aria-hidden="true"
                className="absolute -bottom-1 start-0 h-[3px] w-8 rounded-full bg-brand-gradient"
              />
            </span>
          </h2>
          <div className="edge-fade-x -mx-3 flex snap-x gap-3 overflow-x-auto px-3 pb-2 scrollbar-slim sm:mx-0 sm:px-0">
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
    <div className="flex items-baseline justify-between gap-2 border-b border-border/50 pb-2 sm:block sm:border-0 sm:pb-0">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-0.5 font-semibold">{value}</dd>
    </div>
  );
}
