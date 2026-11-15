import { formatDistanceToNow } from "date-fns";
import {
  ar as arLocale,
  de as deLocale,
  enUS,
  es as esLocale,
  fr as frLocale,
  tr as trLocale,
  type Locale,
} from "date-fns/locale";
import type { Lang } from "./i18n";

/** date-fns locales for the UI languages (English fallback). */
const DATE_LOCALES: Record<Lang, Locale> = {
  en: enUS,
  de: deLocale,
  ar: arLocale,
  tr: trLocale,
  fr: frLocale,
  es: esLocale,
};

/**
 * Human "time ago" string, localized for the active UI language.
 * Falls back to English formatting for unknown languages.
 */
export function timeAgo(iso: string | Date, lang: Lang = "en"): string {
  try {
    const date = typeof iso === "string" ? new Date(iso) : iso;
    return formatDistanceToNow(date, {
      addSuffix: true,
      locale: DATE_LOCALES[lang] ?? enUS,
    });
  } catch {
    return "";
  }
}

export function formatDateTime(iso: string | Date): string {
  const date = typeof iso === "string" ? new Date(iso) : iso;
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

const AVATAR_COLORS = [
  "bg-amber-500",
  "bg-rose-500",
  "bg-emerald-600",
  "bg-teal-600",
  "bg-violet-600",
  "bg-orange-600",
  "bg-lime-600",
  "bg-fuchsia-600",
];

export function avatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export function formatViews(views: number): string {
  if (views >= 1000) {
    return `${(views / 1000).toFixed(views >= 10000 ? 0 : 1)}k`;
  }
  return String(views);
}

export const CONDITION_LABELS: Record<string, string> = {
  new: "New",
  like_new: "Like new",
  good: "Good",
  used: "Used",
};

export const PRICE_TYPE_LABELS: Record<string, string> = {
  fixed: "Fixed price",
  negotiable: "Negotiable",
  free: "Give away for free",
  swap: "Swap / trade",
};
