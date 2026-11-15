"use client";

import { useCallback } from "react";
import { useAppStore } from "@/store/app-store";
import { DICTIONARIES, type Lang } from "@/lib/i18n";
import type { TKey } from "@/lib/i18n/en";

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
      const dict = DICTIONARIES[lang] ?? DICTIONARIES.en;
      let text = dict[key] ?? DICTIONARIES.en[key] ?? String(key);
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
export function useCategoryName() {
  const lang = useAppStore((s) => s.language);

  return useCallback(
    (slug: string, fallbackName: string): string => {
      const dict = DICTIONARIES[lang] ?? DICTIONARIES.en;
      const key = `category.${slug}` as TKey;
      return dict[key] ?? DICTIONARIES.en[key] ?? fallbackName;
    },
    [lang],
  );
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
