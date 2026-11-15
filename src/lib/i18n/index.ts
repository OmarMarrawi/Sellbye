import { en, type Dict, type TKey } from "./en";
import { de } from "./de";
import { ar } from "./ar";
import { tr } from "./tr";
import { fr } from "./fr";
import { es } from "./es";

export const LANGUAGES = ["en", "de", "ar", "tr", "fr", "es"] as const;

export type Lang = (typeof LANGUAGES)[number];

export const DICTIONARIES: Record<Lang, Dict> = { en, de, ar, tr, fr, es };

/** Languages written right-to-left (document direction flips for these). */
export const RTL_LANGUAGES: readonly Lang[] = ["ar"];

export const LANGUAGE_NAMES: Record<Lang, string> = {
  en: "English",
  de: "Deutsch",
  ar: "العربية",
  tr: "Türkçe",
  fr: "Français",
  es: "Español",
};

export const LANGUAGE_FLAGS: Record<Lang, string> = {
  en: "🇬🇧",
  de: "🇩🇪",
  ar: "🇸🇾",
  tr: "🇹🇷",
  fr: "🇫🇷",
  es: "🇪🇸",
};

export function isLang(value: unknown): value is Lang {
  return typeof value === "string" && (LANGUAGES as readonly string[]).includes(value);
}

export type { Dict, TKey };
