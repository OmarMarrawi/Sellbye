"use client";

import {
  Globe2,
  Heart,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useAppStore } from "@/store/app-store";
import { useT, useCategoryName, type TKey } from "@/hooks/use-i18n";
import { CURRENCIES } from "@/lib/currency";
import { BrandMark } from "./brand";
import { categoryIcon } from "@/lib/icons";
import { useCategories } from "@/hooks/use-marketplace";

export function Footer() {
  const navigate = useAppStore((s) => s.navigate);
  const { data: categories } = useCategories();
  const t = useT();
  const categoryName = useCategoryName();
  const topCategories = (categories ?? []).slice(0, 6);

  const whyItems: TKey[] = ["footer.why1", "footer.why2", "footer.why3", "footer.why4"];

  return (
    <footer className="mt-auto border-t bg-background">
      <div className="mx-auto w-full max-w-7xl px-4 py-10">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2">
              <BrandMark className="size-8" />
              <span className="text-base leading-none">
                <span className="font-extrabold text-primary">Sell</span>
                <span className="font-bold text-muted-foreground">bye</span>
              </span>
            </div>
            <p className="mt-3 max-w-xs text-sm text-muted-foreground">
              {t("footer.tagline")}
            </p>
          </div>

          <div>
            <p className="text-sm font-semibold">{t("footer.categories")}</p>
            <ul className="mt-3 grid grid-cols-2 gap-2 text-sm text-muted-foreground">
              {topCategories.map((c) => {
                const Icon = categoryIcon(c.icon);
                return (
                  <li key={c.slug}>
                    <button
                      className="flex items-center gap-1.5 rounded transition hover:text-foreground"
                      onClick={() => navigate({ view: "search", categorySlug: c.slug })}
                    >
                      <Icon className="size-3.5" /> {categoryName(c.slug, c.name)}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div>
            <p className="text-sm font-semibold">{t("footer.why")}</p>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <Globe2 className="size-4 shrink-0 text-primary" /> {t("footer.why1")}
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="size-4 shrink-0 text-primary" /> {t("footer.why2")}
              </li>
              <li className="flex items-center gap-2">
                <Sparkles className="size-4 shrink-0 text-primary" /> {t("footer.why3")}
              </li>
              <li className="flex items-center gap-2">
                <Heart className="size-4 shrink-0 text-primary" /> {t("footer.why4")}
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t pt-5 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <span>{t("footer.copyright", { year: new Date().getFullYear() })}</span>
          <span>{CURRENCIES.join(" / ")}</span>
        </div>
      </div>
    </footer>
  );
}
