"use client";

import {
  ArrowLeftRight,
  RefreshCcw,
  TriangleAlert,
} from "lucide-react";
import { useGoldPrice } from "@/hooks/use-marketplace";
import { useT } from "@/hooks/use-i18n";
import { useAppStore } from "@/store/app-store";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

/* ----------------------------- formatting -------------------------------- */

const sypFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
});

function usdFormatter(maxDigits: number): Intl.NumberFormat {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: maxDigits,
  });
}

/* -------------------------------- skeleton -------------------------------- */

function SypPillSkeleton() {
  const t = useT();
  return (
    <Button
      variant="outline"
      disabled
      className="h-9 gap-1.5 rounded-full border-transparent bg-muted/60 px-2 text-xs font-semibold sm:px-3 sm:text-sm"
      aria-label={t("syp.loadingAria")}
    >
      <ArrowLeftRight className="size-3.5 text-primary/60" aria-hidden="true" />
      <span className="h-3 w-12 animate-pulse rounded-full bg-primary/15 motion-reduce:animate-none" />
      <span className="size-3.5" aria-hidden="true" />
    </Button>
  );
}

/* ------------------------------- component -------------------------------- */

/**
 * Compact "Dollar <-> Syrian Lira" dropdown in the header cluster, styled
 * like the location and gold pills. Shares the gold-price query cache
 * (the backend fetches the SYP rate alongside the metal prices).
 */
export function SypRateDropdown() {
  const { data, isLoading, isError, isFetching, refetch } = useGoldPrice();
  const language = useAppStore((s) => s.language);
  const t = useT();

  if (isLoading) return <SypPillSkeleton />;

  if (isError || !data) {
    return (
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className="h-9 gap-1.5 rounded-full border-transparent bg-muted/60 px-2 text-xs font-semibold sm:px-3 sm:text-sm"
            aria-label={t("syp.unavailable")}
          >
            <TriangleAlert className="size-4 text-amber-600" aria-hidden="true" />
            <span className="tabular-nums">—</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-64 p-3">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <TriangleAlert className="size-3.5" /> {t("syp.unavailable")}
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

  const syp = data.sypPerUsd;
  const rate = sypFormatter.format(syp);
  const oneSypInUsd = usdFormatter(2).format(100 / syp / 100);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className="h-9 gap-1.5 rounded-full border-transparent bg-muted/60 px-2 text-xs font-semibold sm:px-3 sm:text-sm"
          aria-label={t("syp.pillAria", { rate })}
        >
          <ArrowLeftRight
            className="size-3.5 shrink-0 text-primary"
            aria-hidden="true"
          />
          <span className="hidden min-[420px]:inline">$ ⇄ ل.س</span>
          <span
            className={cn(
              "tabular-nums tracking-tight transition-opacity duration-300",
              isFetching && "opacity-70",
            )}
          >
            {rate}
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
        <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          <ArrowLeftRight className="size-3.5 text-primary" aria-hidden="true" />
          {t("syp.title")}
        </p>

        {/* main rate */}
        <div
          aria-live="polite"
          className={cn(
            "rounded-lg bg-linear-to-r from-primary/10 to-transparent p-2.5 transition-opacity duration-300 dark:from-primary/15",
            isFetching && "opacity-70",
          )}
        >
          <p className="text-lg font-bold tabular-nums tracking-tight">
            {t("syp.oneDollar")} <span className="text-muted-foreground">=</span> {rate}{" "}
            <span className="text-xs font-semibold text-muted-foreground">
              {t("syp.lira")}
            </span>
          </p>
          <p className="mt-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">
            {t("syp.subtitle")}
          </p>
        </div>

        {/* inverse rates */}
        <div className="mt-2 space-y-0.5 text-xs">
          <div className="flex items-center justify-between rounded-md px-2 py-1 text-muted-foreground">
            <span>1 {t("syp.lira")}</span>
            <span className="tabular-nums">
              = {new Intl.NumberFormat("en-US", {
                maximumSignificantDigits: 3,
              }).format(1 / syp)} USD
            </span>
          </div>
          <div className="flex items-center justify-between rounded-md px-2 py-1 text-muted-foreground">
            <span>1,000 {t("syp.lira")}</span>
            <span className="tabular-nums">= {usdFormatter(2).format(1000 / syp)}</span>
          </div>
          <div className="flex items-center justify-between rounded-md px-2 py-1 text-muted-foreground">
            <span>$100</span>
            <span className="tabular-nums">= {sypFormatter.format(100 * syp)} {t("syp.lira")}</span>
          </div>
        </div>

        {data.sypStale ? (
          <p className="mt-1.5 px-2 text-[10px] text-amber-600 dark:text-amber-400">
            {t("syp.stale")}
          </p>
        ) : null}

        {/* footer */}
        <div className="mt-2 flex items-center justify-between border-t pt-2">
          <span className="text-[10px] text-muted-foreground">
            {t("common.updated")} {timeAgo(data.fetchedAt, language)}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="size-6 rounded-full text-muted-foreground hover:text-foreground"
            aria-label={t("syp.refreshAria")}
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
