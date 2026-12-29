import { en, type Dict, type TKey } from "./en";
import { de } from "./de";
import { ar } from "./ar";

/**
 * Aktive Sprachen: nur Arabisch und Deutsch. Englisch bleibt als
 * Rückfall-Dictionary im Code (und als Quelle für fehlende Schlüssel),
 * wird aber nicht mehr zur Auswahl angeboten.
 */
export const LANGUAGES = ["ar", "de"] as const;

export type Lang = (typeof LANGUAGES)[number];

export const DICTIONARIES: Record<Lang, Dict> = { ar, de };

/** Fallback-Wörterbuch für Schlüssel, die eine Sprache noch nicht hat. */
export const FALLBACK_DICT: Dict = en;

/** Languages written right-to-left (document direction flips for these). */
export const RTL_LANGUAGES: readonly Lang[] = ["ar"];

export const LANGUAGE_NAMES: Record<Lang, string> = {
  ar: "العربية",
  de: "Deutsch",
};

export const LANGUAGE_FLAGS: Record<Lang, string> = {
  ar: "🇸🇾",
  de: "🇩🇪",
};

export function isLang(value: unknown): value is Lang {
  return typeof value === "string" && (LANGUAGES as readonly string[]).includes(value);
}

export type { Dict, TKey };
