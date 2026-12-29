import { create } from "zustand";
import { findCity } from "@/lib/cities";
import { isLang, type Lang } from "@/lib/i18n";
import type { Currency, UserDTO } from "@/lib/types";

export type View =
  | "home"
  | "search"
  | "detail"
  | "post"
  | "chats"
  | "favorites"
  | "myads";

export interface Route {
  view: View;
  listingId?: string;
  /** When set, the post view opens in edit mode for this listing. */
  editListingId?: string;
  conversationId?: string;
  categorySlug?: string;
}

interface AppState {
  ready: boolean;
  userId: string | null;
  userName: string | null;
  /** Email of the logged-in user (null for demo/guest identities). */
  userEmail: string | null;
  /** True when the user registered/logged in with email + password. */
  isLoggedIn: boolean;
  language: Lang;
  currency: Currency;
  /** Selected city name or null when Worldwide / country-only. */
  location: string | null;
  /** Selected country. Set together with a city (its country) or alone for "whole country". */
  locationCountry: string | null;
  route: Route;
  history: Route[];
  searchQuery: string;

  setReady: (ready: boolean) => void;
  /** Demo/guest identity (no email/password). */
  setUser: (id: string, name: string) => void;
  /** Registered user from a session (login/register). */
  setAuthUser: (user: UserDTO) => void;
  clearAuth: () => void;
  setLanguage: (language: Lang) => void;
  setCurrency: (currency: Currency) => void;
  /** Select a city (with its country), a whole country (city=null), or Worldwide (both null). */
  setLocation: (city: string | null, country?: string | null) => void;
  setSearchQuery: (q: string) => void;
  navigate: (route: Route) => void;
  back: () => void;
}

const STORAGE_KEY = "sellbye-prefs";

interface PersistedPrefs {
  userId?: string;
  currency?: Currency;
  language?: Lang;
  location?: string | null;
  locationCountry?: string | null;
  /** True once the user manually picked a location (skips profile-country default). */
  locationTouched?: boolean;
}

/**
 * Sprache des Nutzers aus dem Browser: Arabisch, wenn der Browser Arabisch
 * bevorzugt, sonst Deutsch. Nur diese zwei Sprachen sind aktiv.
 */
export function detectBrowserLanguage(): Lang {
  if (typeof navigator === "undefined") return "de";
  const list = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const raw of list) {
    const code = String(raw).toLowerCase().split("-")[0];
    if (code === "ar") return "ar";
    if (code === "de") return "de";
  }
  return "de";
}

export function loadPrefs(): PersistedPrefs {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as PersistedPrefs;
  } catch {
    return {};
  }
}

function savePrefs(prefs: PersistedPrefs) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // storage unavailable - ignore
  }
}

export const useAppStore = create<AppState>((set, get) => ({
  ready: false,
  userId: null,
  userName: null,
  userEmail: null,
  isLoggedIn: false,
  language: "de",
  currency: "USD",
  location: null,
  locationCountry: null,
  route: { view: "home" },
  history: [],
  searchQuery: "",

  setReady: (ready) => set({ ready }),

  setUser: (id, name) => {
    savePrefs({ ...loadPrefs(), userId: id });
    set({ userId: id, userName: name });
  },

  setAuthUser: (user) => {
    savePrefs({ ...loadPrefs(), userId: user.id });
    set({
      userId: user.id,
      userName: user.name,
      userEmail: user.email ?? null,
      isLoggedIn: true,
      language: isLang(user.language) ? user.language : get().language,
    });
  },

  clearAuth: () => {
    set({ userEmail: null, isLoggedIn: false });
  },

  setLanguage: (language) => {
    savePrefs({ ...loadPrefs(), language });
    set({ language });
  },

  setCurrency: (currency) => {
    savePrefs({ ...loadPrefs(), currency });
    set({ currency });
  },

  setLocation: (city, country = null) => {
    // Resolve the country automatically when a known city is picked.
    const resolved =
      city
        ? country ?? findCity(city)?.country ?? null
        : country;
    savePrefs({
      ...loadPrefs(),
      location: city,
      locationCountry: resolved,
      locationTouched: true,
    });
    set({ location: city, locationCountry: resolved });
  },

  setSearchQuery: (searchQuery) => set({ searchQuery }),

  navigate: (route) => {
    const { route: current, history } = get();
    set({
      route,
      history: [...history.slice(-19), current],
    });
    if (typeof window !== "undefined") window.scrollTo({ top: 0 });
  },

  back: () => {
    const { history } = get();
    const previous = history[history.length - 1];
    set({
      route: previous ?? { view: "home" },
      history: history.slice(0, -1),
    });
    if (typeof window !== "undefined") window.scrollTo({ top: 0 });
  },
}));
