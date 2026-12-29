"use client";

import {
  Coins,
  Minus,
  RadioTower,
  RefreshCcw,
  TrendingDown,
  TrendingUp,
  TriangleAlert,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useGoldPrice } from "@/hooks/use-marketplace";
import { CURRENCY_SYMBOLS } from "@/lib/currency";
import { useT } from "@/hooks/use-i18n";
import { timeAgo } from "@/lib/format";
import type { Currency, MetalQuoteDTO } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

/* ----------------------------- formatting -------------------------------- */

/** Purity factors: 24K is pure spot gold, 21K = 21/24 = 0.875. */
export const KARAT_21 = 21 / 24;
export const KARAT_24 = 1;

function perGram(
  quote: MetalQuoteDTO,
  rate: number,
  currency: Currency,
  factor: number,
  digits = 2,
): string {
  const value = quote.usdPerGram * factor * rate;
  // The Syrian pound has no cents and a huge range: whole numbers only.
  if (currency === "SYP") {
    return `${CURRENCY_SYMBOLS.SYP} ${new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 0,
    }).format(Math.round(value))}`;
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

/* ----------------------------- change badge ------------------------------- */

function ChangeBadge({
  quote,
  rate,
  currency,
  factor = 1,
}: {
  quote: MetalQuoteDTO;
  rate: number;
  currency: Currency;
  factor?: number;
}) {
  const { changePercent, changeUsdPerOunce } = quote;

  if (changePercent === null) {
    return (
      <span className="inline-flex shrink-0 items-center rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-muted-foreground">
        —
      </span>
    );
  }

  const flat = Math.abs(changePercent) < 0.005;
  const up = changePercent > 0;
  const Icon: LucideIcon = flat ? Minus : up ? TrendingUp : TrendingDown;
  // USD/oz change -> USD/g change -> karat-adjusted -> display currency.
  const abs =
    changeUsdPerOunce !== null
      ? (Math.abs(changeUsdPerOunce) / 31.1034768) * factor * rate
      : null;
  const signedAbs =
    abs !== null
      ? currency === "SYP"
        ? `${CURRENCY_SYMBOLS.SYP} ${new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(Math.round(abs))}`
        : new Intl.NumberFormat("en-US", {
            style: "currency",
            currency,
            maximumFractionDigits: 2,
          }).format(abs)
      : null;

  return (
    <span
      title={signedAbs ? `${flat ? "" : up ? "+" : "-"}${signedAbs}/g · 24h` : undefined}
      className={cn(
        "inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums",
        flat && "bg-muted text-muted-foreground",
        !flat &&
          up &&
          "bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400",
        !flat &&
          !up &&
          "bg-red-500/10 text-red-600 dark:bg-red-500/15 dark:text-red-400",
      )}
    >
      <Icon className="size-2.5" aria-hidden="true" />
      {flat ? "0.00%" : `${up ? "+" : ""}${changePercent.toFixed(2)}%`}
    </span>
  );
}

/* -------------------------------- skeleton -------------------------------- */

function GoldPillSkeleton() {
  const t = useT();
  return (
    <Button
      variant="outline"
      disabled
      className="h-9 gap-1.5 rounded-full border-transparent bg-muted/60 px-2 text-xs font-semibold sm:px-3 sm:text-sm"
      aria-label={t("gold.loadingAria")}
    >
      <Coins className="size-4 text-amber-500/60" aria-hidden="true" />
      <span className="h-3 w-16 animate-pulse rounded-full bg-amber-500/20 motion-reduce:animate-none" />
      <span className="size-3.5" aria-hidden="true" />
    </Button>
  );
}

/* ------------------------------ karat row --------------------------------- */

function KaratRow({
  label,
  purity,
  quote,
  rate,
  currency,
  factor,
}: {
  label: string;
  purity: string;
  quote: MetalQuoteDTO;
  rate: number;
  currency: Currency;
  factor: number;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="inline-flex min-w-0 items-baseline gap-1.5">
        <span className="text-xs font-semibold">{label}</span>
        <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          {purity}
        </span>
      </span>
      <span className="inline-flex shrink-0 items-baseline gap-1.5">
        <span className="text-sm font-bold tabular-nums tracking-tight text-amber-700 dark:text-amber-300">
          {perGram(quote, rate, currency, factor)}
          <span className="ms-0.5 text-[10px] font-semibold text-muted-foreground">/g</span>
        </span>
        <ChangeBadge quote={quote} rate={rate} currency={currency} factor={factor} />
      </span>
    </div>
  );
}

/* ------------------------------- component -------------------------------- */

/**
 * Compact gold price dropdown in the header cluster (styled like the
 * location picker). Shows the live 1-gram price for 21 Karat (top) and
 * 24 Karat (below) - no ounce, no silver, no horizontal scrolling.
 */
export function GoldPriceDropdown() {
  const { data, isLoading, isError, isFetching, refetch } = useGoldPrice();
  const currency = useAppStore((s) => s.currency);
  const language = useAppStore((s) => s.language);
  const t = useT();

  /* ---- loading ---- */
  if (isLoading) return <GoldPillSkeleton />;

  /* ---- error ---- */
  if (isError || !data) {
    return (
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className="h-9 gap-1.5 rounded-full border-transparent bg-muted/60 px-2 text-xs font-semibold sm:px-3 sm:text-sm"
            aria-label={t("gold.unavailable")}
          >
            <TriangleAlert className="size-4 text-amber-600" aria-hidden="true" />
            <span className="hidden sm:inline">{t("gold.pill")}</span>
            <span className="tabular-nums">—</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-64 p-3">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <TriangleAlert className="size-3.5" /> {t("gold.unavailable")}
          </p>
          <Button
            size="sm"
            className="mt-2 w-full rounded-lg"
            onClick={() => void refetch()}
          >
            <RefreshCcw className="size-3.5" /> {t("common.retry")}
          </Button>
        </PopoverContent>
      </Popover>
    );
  }

  const rate = data.rates[currency] ?? 1;
  const pill21 = perGram(data.gold, rate, currency, KARAT_21);
  const pill24 = perGram(data.gold, rate, currency, KARAT_24);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className="h-9 gap-1.5 rounded-full border-transparent bg-muted/60 px-2 text-xs font-semibold sm:px-3 sm:text-sm"
          aria-label={t("gold.pillAria", { k21: pill21, k24: pill24 })}
        >
          <Coins className="size-4 shrink-0 text-amber-500 dark:text-amber-400" aria-hidden="true" />
          <span className="hidden min-[420px]:inline">{t("gold.pill")}</span>
          <span className="tabular-nums tracking-tight">
            {/* shortened (no decimals, no unit below 420px) so the header row never overflows */}
            <span className="sm:hidden">
              {perGram(data.gold, rate, currency, KARAT_21, 0)}
              <span className="hidden min-[420px]:inline">/g</span>
            </span>
            <span className="hidden sm:inline">{pill21}/g</span>
          </span>
          <svg
            className="hidden size-3.5 shrink-0 opacity-60 min-[420px]:block"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </Button>
      </PopoverTrigger>

      <PopoverContent align="end" className="w-64 p-3">
        {/* header */}
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <Coins className="size-3.5 text-amber-500 dark:text-amber-400" aria-hidden="true" />
            {t("gold.title")}
          </p>
          {data.stale ? (
            <span
              title={t("gold.delayed")}
              className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-600 dark:text-amber-400"
            >
              <RadioTower className="size-3" aria-hidden="true" /> {t("gold.delayed")}
            </span>
          ) : (
            <span className="flex items-center gap-1.5" title={t("gold.live")}>
              <span className="relative flex size-2" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:animate-none" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                {t("gold.live")}
              </span>
            </span>
          )}
        </div>

        {/* 21K on top, 24K below - per gram in the display currency */}
        <div
          aria-live="polite"
          className={cn(
            "space-y-2 rounded-lg bg-linear-to-r from-amber-50 to-transparent p-2.5 transition-opacity duration-300 dark:from-amber-950/40",
            isFetching && "opacity-70",
          )}
        >
          <KaratRow
            label={t("gold.karat21")}
            purity="875"
            quote={data.gold}
            rate={rate}
            currency={currency}
            factor={KARAT_21}
          />
          <div className="border-t border-amber-500/15 dark:border-amber-500/20" />
          <KaratRow
            label={t("gold.karat24")}
            purity="999"
            quote={data.gold}
            rate={rate}
            currency={currency}
            factor={KARAT_24}
          />
        </div>

        <p className="mt-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
          {t("gold.footerNote")}
        </p>

        {/* footer */}
        <div className="mt-2 flex items-center justify-between border-t pt-2">
          <span className="text-[10px] text-muted-foreground">
            {t("common.updated")} {timeAgo(data.fetchedAt, language)}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="size-6 rounded-full text-muted-foreground hover:text-foreground"
            aria-label={t("gold.refreshAria")}
            onClick={() => void refetch()}
          >
            <RefreshCcw
              className={cn(
                "size-3.5",
                isFetching && "animate-spin motion-reduce:animate-none",
              )}
              aria-hidden="true"
            />
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
