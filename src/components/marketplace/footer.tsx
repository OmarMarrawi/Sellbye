"use client";

import { ArrowUpRight, Heart, ShieldCheck, Sparkles, Store } from "lucide-react";
import { useAppStore } from "@/store/app-store";
import { useT, useCategoryName } from "@/hooks/use-i18n";
import { CURRENCIES } from "@/lib/currency";
import { BrandMark } from "./brand";
import { categoryIcon } from "@/lib/icons";
import { useCategories } from "@/hooks/use-marketplace";

/**
 * Footer — the last screen of the page gets the same care as the first.
 *
 * Three columns on desktop (brand + pitch, categories, why Sellbye), a slim
 * legal bar underneath, and a dark navy strip at the very bottom that carries
 * the brand colours of the header so the page closes on a stable note.
 */
export function Footer() {
  const navigate = useAppStore((s) => s.navigate);
  const { data: categories } = useCategories();
  const t = useT();
  const categoryName = useCategoryName();
  const topCategories = (categories ?? []).slice(0, 8);

  return (
    <footer className="mt-auto border-t border-border/80 bg-background">
      <div className="mx-auto w-full max-w-7xl px-4 py-12">
        <div className="grid gap-10 md:grid-cols-[1.2fr_1fr_1fr] lg:gap-16">
          {/* ------------------------------ brand ------------------------------ */}
          <div>
            <button
              type="button"
              onClick={() => navigate({ view: "home" })}
              className="press inline-flex items-center gap-2 rounded-md text-start"
            >
              <BrandMark className="size-9" />
              <span className="text-lg leading-none">
                <span className="font-extrabold tracking-tight text-primary">Sell</span>
                <span className="font-bold tracking-tight text-muted-foreground">bye</span>
              </span>
            </button>

            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
              {t("footer.tagline")}
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
                <Store className="size-3.5 text-primary" aria-hidden="true" />
                {t("footer.marketSyriaGermany")}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
                <ShieldCheck className="size-3.5 text-primary" aria-hidden="true" />
                {t("footer.badgeSafe")}
              </span>
            </div>
          </div>

          {/* --------------------------- categories --------------------------- */}
          <div>
            <p className="text-sm font-bold uppercase tracking-wider text-foreground">
              {t("footer.categories")}
            </p>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
              {topCategories.map((c) => {
                const Icon = categoryIcon(c.icon);
                return (
                  <li key={c.slug}>
                    <button
                      type="button"
                      onClick={() => navigate({ view: "search", categorySlug: c.slug })}
                      className="group flex items-center gap-1.5 text-start text-muted-foreground transition hover:text-primary"
                    >
                      <Icon className="size-3.5 shrink-0 text-muted-foreground/70 transition group-hover:text-primary" aria-hidden="true" />
                      <span className="truncate">{categoryName(c.slug, c.name)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* ------------------------------ why ------------------------------- */}
          <div>
            <p className="text-sm font-bold uppercase tracking-wider text-foreground">
              {t("footer.why")}
            </p>
            <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <span className="leading-snug">{t("footer.why2")}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <span className="leading-snug">{t("footer.why3")}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Heart className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <span className="leading-snug">{t("footer.why4")}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* ------------------------------ legal ------------------------------ */}
        <div className="mt-10 flex flex-col gap-3 border-t border-border/80 pt-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>{t("footer.copyright", { year: new Date().getFullYear() })}</span>
          <span className="flex items-center gap-1.5">
            <span className="font-medium">{t("footer.currencyLabel")}:</span>
            {CURRENCIES.join(" · ")}
          </span>
        </div>
      </div>

      {/* ---------------------- navy closing strip ---------------------- */}
      <div className="bg-primary">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-2 px-4 py-3 text-xs text-primary-foreground/80 sm:flex-row">
          <span>{t("footer.bottomNote")}</span>
          <button
            type="button"
            onClick={() => navigate({ view: "post" })}
            className="press inline-flex items-center gap-1 rounded-full bg-[var(--highlight)] px-3 py-1.5 text-xs font-bold text-[oklch(0.145_0.008_250)] transition hover:brightness-95"
          >
            {t("footer.cta")}
            <ArrowUpRight className="size-3.5 rtl:-scale-x-100" aria-hidden="true" />
          </button>
        </div>
      </div>
    </footer>
  );
}
