"use client";

import { useMemo, useState } from "react";
import { useSyncExternalStore } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Globe2,
  Heart,
  Languages,
  LogIn,
  LogOut,
  MapPin,
  MessageCircle,
  Moon,
  Package,
  Pencil,
  RefreshCcw,
  Search,
  Sun,
  UserRoundPlus,
  Search as SearchIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import { api } from "@/lib/api-client";
import {
  COUNTRIES_DATA,
  GLOBAL_CITIES,
  REGIONS,
  countryFlag,
} from "@/lib/cities";
import type { CountryEntry, RegionId } from "@/lib/cities";
import { CURRENCIES, CURRENCY_SYMBOLS } from "@/lib/currency";
import {
  LANGUAGES,
  LANGUAGE_FLAGS,
  LANGUAGE_NAMES,
  type Lang,
} from "@/lib/i18n";
import type { Currency, UserDTO } from "@/lib/types";
import { useAppStore } from "@/store/app-store";
import { useT, type TKey } from "@/hooks/use-i18n";
import { BrandLogo } from "./brand";
import { GoldPriceDropdown } from "./gold-price-dropdown";
import { SypRateDropdown } from "./syp-rate-dropdown";
import { AuthDialog, type AuthMode } from "./auth-dialog";
import { ProfileDialog } from "./profile-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { avatarColor, initials } from "@/lib/format";
import { cn } from "@/lib/utils";

const subscribeNoop = () => () => {};

interface CountryGroup {
  country: CountryEntry;
  cities: string[];
}

export function Header() {
  const {
    userId,
    userName,
    userEmail,
    isLoggedIn,
    language,
    currency,
    location,
    locationCountry,
    searchQuery,
    route,
    setSearchQuery,
    setCurrency,
    setLanguage,
    setLocation,
    navigate,
    back,
  } = useAppStore();
  const queryClient = useQueryClient();
  const { theme, setTheme } = useTheme();
  const t = useT();
  // Client-only flag without setState-in-effect (SSR snapshot is false).
  const mounted = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );

  const [authDialog, setAuthDialog] = useState<null | AuthMode>(null);
  const [profileOpen, setProfileOpen] = useState(false);

  const regionLabels = useMemo(
    () =>
      Object.fromEntries(
        REGIONS.map((r) => [r.id, t(r.labelKey as TKey)]),
      ) as Record<RegionId, string>,
    [t],
  );

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (route.view !== "search") navigate({ view: "search" });
  };

  const logout = async () => {
    try {
      await api<{ ok: boolean }>("/api/auth/logout", { method: "POST" });
      // Fresh guest bootstrap on reload (prefs userId dropped).
      try {
        const prefs = JSON.parse(localStorage.getItem("sellbye-prefs") ?? "{}");
        delete prefs.userId;
        localStorage.setItem("sellbye-prefs", JSON.stringify(prefs));
      } catch {
        // ignore
      }
      toast.success(t("auth.loggedOut"));
      window.location.reload();
    } catch {
      toast.error(t("common.error"));
    }
  };

  const switchIdentity = async () => {
    try {
      const res = await api<{ user: UserDTO }>("/api/me", { method: "POST", json: {} });
      useAppStore.getState().setUser(res.user.id, res.user.name);
      queryClient.invalidateQueries();
      toast.success(t("profile.identitySwitched", { name: res.user.name }));
    } catch {
      toast.error(t("common.error"));
    }
  };

  /** Switch UI language locally and persist it to the profile when signed in. */
  const changeLanguage = (l: Lang) => {
    setLanguage(l);
    if (isLoggedIn) {
      api<{ user: UserDTO }>("/api/me", { method: "PATCH", json: { language: l } }).catch(() => {
        /* non-critical - local preference is already saved */
      });
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto w-full max-w-7xl px-3 sm:px-4">
        <div className="flex h-16 items-center gap-2 sm:gap-3">
          {route.view !== "home" ? (
            <Button
              variant="ghost"
              size="icon"
              className="size-9 shrink-0 rounded-full md:hidden"
              aria-label={t("header.back")}
              onClick={back}
            >
              <ArrowLeft className="size-5" />
            </Button>
          ) : null}

          <button
            className="flex shrink-0 items-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => navigate({ view: "home" })}
            aria-label={t("header.sellbyeHome")}
          >
            <BrandLogo />
          </button>

          <form onSubmit={submitSearch} className="hidden min-w-0 flex-1 md:flex" role="search">
            <div className="relative w-full max-w-xl">
              <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("header.searchPlaceholder")}
                className="rounded-full bg-muted/60 ps-10 pe-4 h-10 border-transparent focus-visible:bg-background"
                aria-label={t("header.searchPlaceholderMobile")}
              />
            </div>
          </form>

          <div className="ms-auto flex items-center gap-1 sm:gap-2">
            {/* Live gold price (1 g, 21K/24K) - compact dropdown, styled like the location picker */}
            <GoldPriceDropdown />

            {/* Dollar <-> Syrian Lira rate - compact dropdown */}
            <SypRateDropdown />

            {/* Location picker - searchable, grouped by region & country */}
            <LocationPicker
              location={location}
              locationCountry={locationCountry}
              setLocation={setLocation}
              title={t("location.title")}
              worldwide={t("location.worldwide")}
              allOfCountry={(c) => t("location.allOfCountry", { country: c })}
              searchPlaceholder={t("location.searchPlaceholder")}
              noResults={t("location.noResults")}
              regionLabels={regionLabels}
            />

            {/* Currency (EUR removed - USD/GBP only; hidden on phones, in profile menu) */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  className="hidden h-9 rounded-full border-transparent bg-muted/60 px-2 text-xs font-semibold sm:inline-flex sm:px-3 sm:text-sm"
                  aria-label={t("currency.aria")}
                >
                  {CURRENCY_SYMBOLS[currency]}
                  <span className="hidden sm:inline">{currency}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>{t("currency.label")}</DropdownMenuLabel>
                {CURRENCIES.map((c) => (
                  <DropdownMenuItem
                    key={c}
                    onClick={() => setCurrency(c as Currency)}
                    className={cn(currency === c && "bg-accent")}
                  >
                    {CURRENCY_SYMBOLS[c]} {c}
                    {currency === c && <Check className="ms-auto size-4 text-primary" />}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Language switcher (hidden on phones - also in the profile menu) */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="hidden size-9 rounded-full sm:inline-flex"
                  aria-label={t("header.language")}
                >
                  <Languages className="size-4.5" />
                </Button>
              </DropdownMenuTrigger>
              <LanguageMenuContent
                language={language}
                setLanguage={changeLanguage}
                label={t("header.language")}
              />
            </DropdownMenu>

            {/* Theme toggle (hidden on phones - available in the profile menu) */}
            <Button
              variant="ghost"
              size="icon"
              className="hidden size-9 rounded-full sm:inline-flex"
              aria-label={t("header.themeToggle")}
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {mounted && theme === "dark" ? (
                <Sun className="size-4.5" />
              ) : (
                <Moon className="size-4.5" />
              )}
            </Button>

            {/* Profile */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={t("profile.menu")}
                >
                  <Avatar className="size-9 border">
                    <AvatarFallback
                      className={cn("text-xs font-bold text-white", avatarColor(userName ?? "U"))}
                    >
                      {initials(userName ?? "U")}
                    </AvatarFallback>
                  </Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel>
                  <span className="block truncate">{userName ?? t("profile.guest")}</span>
                  <span className="block truncate text-xs font-normal text-muted-foreground">
                    {isLoggedIn ? userEmail : t("profile.demoHint")}
                  </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />

                {isLoggedIn ? (
                  <DropdownMenuItem onClick={() => setProfileOpen(true)}>
                    <Pencil className="size-4" /> {t("profile.editProfile")}
                  </DropdownMenuItem>
                ) : (
                  <>
                    <DropdownMenuItem onClick={() => setAuthDialog("login")}>
                      <LogIn className="size-4" /> {t("profile.login")}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setAuthDialog("register")}>
                      <UserRoundPlus className="size-4" /> {t("profile.signup")}
                    </DropdownMenuItem>
                  </>
                )}

                <DropdownMenuItem onClick={() => navigate({ view: "myads" })}>
                  <Package className="size-4" /> {t("profile.myAds")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate({ view: "favorites" })}>
                  <Heart className="size-4" /> {t("profile.favorites")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate({ view: "chats" })}>
                  <MessageCircle className="size-4" /> {t("profile.chats")}
                </DropdownMenuItem>

                <DropdownMenuSeparator />
                <DropdownMenuLabel>{t("currency.label")}</DropdownMenuLabel>
                {CURRENCIES.map((c) => (
                  <DropdownMenuItem
                    key={c}
                    onClick={() => setCurrency(c as Currency)}
                    className={cn(currency === c && "bg-accent")}
                  >
                    {CURRENCY_SYMBOLS[c]} {c}
                    {currency === c && <Check className="ms-auto size-4 text-primary" />}
                  </DropdownMenuItem>
                ))}

                {/* Language entries - reachable on phones too */}
                <div className="sm:hidden">
                  <DropdownMenuSeparator />
                  <LanguageMenuItems
                    language={language}
                    setLanguage={changeLanguage}
                  />
                </div>

                <DropdownMenuItem
                  onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                >
                  {mounted && theme === "dark" ? (
                    <Sun className="size-4" />
                  ) : (
                    <Moon className="size-4" />
                  )}
                  {mounted && theme === "dark" ? t("header.lightMode") : t("header.darkMode")}
                </DropdownMenuItem>

                <DropdownMenuItem onClick={() => navigate({ view: "post" })}>
                  <MapPin className="size-4" /> {t("profile.postAd")}
                </DropdownMenuItem>

                <DropdownMenuSeparator />
                {isLoggedIn ? (
                  <DropdownMenuItem onClick={logout}>
                    <LogOut className="size-4" /> {t("profile.logout")}
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem onClick={switchIdentity} disabled={!userId}>
                    <RefreshCcw className="size-4" /> {t("profile.newDemoIdentity")}
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Mobile search row */}
        <form onSubmit={submitSearch} className="pb-3 md:hidden" role="search">
          <div className="relative">
            <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("header.searchPlaceholderMobile")}
              className="rounded-full bg-muted/60 ps-10 h-10 border-transparent focus-visible:bg-background"
              aria-label={t("header.searchPlaceholderMobile")}
            />
          </div>
        </form>
      </div>

      <AuthDialog
        open={authDialog !== null}
        onOpenChange={(open) => setAuthDialog(open ? authDialog ?? "login" : null)}
        initialMode={authDialog ?? "login"}
      />
      <ProfileDialog open={profileOpen} onOpenChange={setProfileOpen} />
    </header>
  );
}

/* ------------------------------ language menu ----------------------------- */

function LanguageMenuItems({
  language,
  setLanguage,
}: {
  language: Lang;
  setLanguage: (l: Lang) => void;
}) {
  return (
    <>
      {LANGUAGES.map((l) => (
        <DropdownMenuItem
          key={l}
          onClick={() => setLanguage(l)}
          className={cn(language === l && "bg-accent")}
        >
          <span aria-hidden="true">{LANGUAGE_FLAGS[l]}</span>
          {LANGUAGE_NAMES[l]}
          {language === l && <Check className="ms-auto size-4 text-primary" />}
        </DropdownMenuItem>
      ))}
    </>
  );
}

function LanguageMenuContent({
  language,
  setLanguage,
  label,
}: {
  language: Lang;
  setLanguage: (l: Lang) => void;
  label: string;
}) {
  return (
    <DropdownMenuContent align="end">
      <DropdownMenuLabel>{label}</DropdownMenuLabel>
      <LanguageMenuItems language={language} setLanguage={setLanguage} />
    </DropdownMenuContent>
  );
}

/* ----------------------------- location picker ---------------------------- */

function LocationPicker({
  location,
  locationCountry,
  setLocation,
  title,
  worldwide,
  allOfCountry,
  searchPlaceholder,
  noResults,
  regionLabels,
}: {
  location: string | null;
  locationCountry: string | null;
  setLocation: (city: string | null, country?: string | null) => void;
  title: string;
  worldwide: string;
  allOfCountry: (country: string) => string;
  searchPlaceholder: string;
  noResults: string;
  regionLabels: Record<RegionId, string>;
}) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  /* Search filters countries by name and cities by name (Middle East first). */
  const groups = useMemo<CountryGroup[]>(() => {
    if (!q) return COUNTRIES_DATA.map((country) => ({ country, cities: country.cities }));
    const out: CountryGroup[] = [];
    for (const country of COUNTRIES_DATA) {
      if (country.name.toLowerCase().includes(q)) {
        out.push({ country, cities: country.cities });
      } else {
        const matched = country.cities.filter((c) => c.toLowerCase().includes(q));
        if (matched.length > 0) out.push({ country, cities: matched });
      }
    }
    return out;
  }, [q]);

  /* Group the result by region, preserving the Middle-East-first order. */
  const byRegion = useMemo(() => {
    return REGIONS.map((region) => ({
      region,
      groups: groups.filter((g) => g.country.region === region.id),
    })).filter((entry) => entry.groups.length > 0);
  }, [groups]);

  const totalCities = useMemo(
    () => GLOBAL_CITIES.length,
    [],
  );

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className="h-9 rounded-full border-transparent bg-muted/60 px-2 text-xs font-medium sm:px-3 sm:text-sm"
          aria-label={title}
        >
          <MapPin className="size-4 text-primary" />
          <span className="hidden max-w-28 truncate sm:inline">
            {location ?? locationCountry ?? worldwide}
          </span>
          <ChevronDown className="hidden size-3.5 opacity-60 min-[420px]:block" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-3">
        <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          <Globe2 className="size-3.5" /> {title}
        </p>

        {/* Search countries and cities */}
        <div className="relative mb-2">
          <SearchIcon className="pointer-events-none absolute start-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder}
            className="h-9 rounded-full bg-muted/60 ps-9 text-sm"
            aria-label={searchPlaceholder}
          />
        </div>

        <div className="mb-2">
          <Button
            variant={location === null && locationCountry === null ? "secondary" : "ghost"}
            size="sm"
            className="w-full justify-start rounded-lg"
            onClick={() => setLocation(null, null)}
          >
            <Globe2 className="size-4" /> {worldwide}
          </Button>
        </div>

        <div className="max-h-80 space-y-3 overflow-y-auto scrollbar-slim">
          {byRegion.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">{noResults}</p>
          ) : (
            byRegion.map(({ region, groups: regionGroups }) => (
              <div key={region.id}>
                <p className="mb-1 flex items-center gap-1.5 px-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  <span aria-hidden="true">{region.flag}</span>
                  {regionLabels[region.id]}
                  <span className="text-[9px] font-medium normal-case opacity-70">
                    ({regionGroups.reduce((n, g) => n + g.cities.length, 0)}/{totalCities})
                  </span>
                </p>
                {regionGroups.map(({ country, cities }) => {
                  const countryActive = !location && locationCountry === country.name;
                  return (
                    <div key={country.code} className="mb-2">
                      {/* whole-country entry - shows all ads of that country */}
                      <Button
                        variant={countryActive ? "secondary" : "ghost"}
                        size="sm"
                        className="h-8 w-full justify-start rounded-lg text-xs font-semibold"
                        onClick={() => setLocation(null, country.name)}
                        aria-label={allOfCountry(country.name)}
                      >
                        <span aria-hidden="true">{countryFlag(country.name)}</span>
                        {allOfCountry(country.name)}
                        {countryActive ? (
                          <Check className="ms-auto size-3.5 text-primary" />
                        ) : null}
                      </Button>
                      {/* cities of that country */}
                      <div className="mt-1 grid grid-cols-2 gap-1">
                        {cities.map((city) => (
                          <Button
                            key={city}
                            variant={location === city ? "secondary" : "ghost"}
                            size="sm"
                            className="justify-start rounded-lg text-start"
                            onClick={() => setLocation(city, country.name)}
                          >
                            <span className="truncate">
                              {city}
                              <span className="block text-[10px] font-normal text-muted-foreground">
                                {country.name}
                              </span>
                            </span>
                          </Button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
