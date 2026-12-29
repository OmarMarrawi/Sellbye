"use client";

import { useCallback, useMemo } from "react";
import { useAppStore } from "@/store/app-store";
import { DICTIONARIES, FALLBACK_DICT, type Lang } from "@/lib/i18n";
import type { TKey } from "@/lib/i18n/en";
import type { CategoryDTO } from "@/lib/types";

export type TranslateFn = (
  key: TKey,
  params?: Record<string, string | number>,
) => string;

/**
 * Translation hook for the client i18n system. Returns t(key, params) for
 * the language selected in the app store, falling back to English.
 */
export function useT(): TranslateFn {
  const lang = useAppStore((s) => s.language);

  return useCallback<TranslateFn>(
    (key, params) => {
      const dict = DICTIONARIES[lang] ?? FALLBACK_DICT;
      let text = dict[key] ?? FALLBACK_DICT[key] ?? String(key);
      if (params) {
        for (const [name, value] of Object.entries(params)) {
          text = text.replaceAll(`{${name}}`, String(value));
        }
      }
      return text;
    },
    [lang],
  );
}

/**
 * Localized category names. Categories live in the database with an English
 * `name`; the UI translates them by slug via the `category.{slug}` keys and
 * falls back to the database name when a slug has no translation yet.
 */
/**
 * Localized category label.
 *
 * The tree ships its own translations on the category row (`names`), so a
 * node's own language wins. The old `category.<slug>` dictionary keys remain
 * as a fallback for rows that predate the tree.
 */
export function useCategoryName() {
  const lang = useAppStore((s) => s.language);

  return useCallback(
    (slug: string, fallbackName: string, names?: Record<string, string> | null): string => {
      const own = names?.[lang] ?? names?.en;
      if (own) return own;
      const dict = DICTIONARIES[lang] ?? FALLBACK_DICT;
      const key = `category.${slug}` as TKey;
      return dict[key] ?? FALLBACK_DICT[key] ?? fallbackName;
    },
    [lang],
  );
}

/** Flat list of every category node in tree order, parents before children. */
export function useCategoryOptions(categories: CategoryDTO[] | undefined) {
  return useMemo(() => {
    const out: { value: string; depth: number; node: CategoryDTO }[] = [];
    const walk = (nodes: CategoryDTO[]) => {
      for (const n of nodes) {
        out.push({ value: n.path || n.slug, depth: n.depth || 1, node: n });
        walk(n.children ?? []);
      }
    };
    walk(categories ?? []);
    return out;
  }, [categories]);
}

/**
 * Localized condition labels. Maps the API condition values (snake_case,
 * e.g. "like_new") onto the dictionary keys ("search.condition.likeNew").
 */
const CONDITION_KEYS: Record<string, TKey> = {
  new: "search.condition.new",
  like_new: "search.condition.likeNew",
  good: "search.condition.good",
  used: "search.condition.used",
};

export function useConditionLabel() {
  const t = useT();
  return useCallback(
    (condition: string): string => t(CONDITION_KEYS[condition] ?? "search.condition.good"),
    [t],
  );
}

export type { Lang, TKey };
