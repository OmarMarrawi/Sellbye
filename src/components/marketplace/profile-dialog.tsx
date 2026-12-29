"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { KeyRound, Loader2, Save, UserRound } from "lucide-react";
import { api } from "@/lib/api-client";
import { useT } from "@/hooks/use-i18n";
import { loadPrefs, useAppStore } from "@/store/app-store";
import { ACTIVE_COUNTRIES, citiesOf } from "@/lib/cities";
import { cityName, countryName } from "@/lib/place-names";
import {
  DICTIONARIES,
  LANGUAGES,
  LANGUAGE_FLAGS,
  LANGUAGE_NAMES,
  type Lang,
} from "@/lib/i18n";
import type { UserDTO } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { useSyncExternalStore } from "react";

const subscribeNoop = () => () => {};

export function ProfileDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useT();
  const queryClient = useQueryClient();
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const { isLoggedIn, userId, userEmail } = useAppStore();

  /* Load the current user (session for logged-in, demo identity for guests). */
  const { data: user, isLoading } = useQuery({
    queryKey: ["me", open, isLoggedIn ? "session" : userId],
    enabled: open && mounted,
    queryFn: async (): Promise<UserDTO> => {
      if (isLoggedIn) {
        const res = await api<{ user: UserDTO }>("/api/me");
        return res.user;
      }
      const prefs = loadPrefs();
      const res = await api<{ user: UserDTO }>("/api/me", {
        method: "POST",
        json: prefs.userId ? { id: prefs.userId } : {},
      });
      return res.user;
    },
  });

  const [name, setName] = useState("");
  const [country, setCountry] = useState("");
  const [city, setCity] = useState("");
  const [language, setLanguage] = useState<Lang>("de");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && user) {
      setName(user.name);
      setCountry(user.country);
      setCity(user.city);
      setLanguage((DICTIONARIES[user.language as Lang] ? user.language : "de") as Lang);
      setCurrentPassword("");
      setNewPassword("");
      setError(null);
    }
  }, [open, user]);

  const cityOptions = useMemo(() => citiesOf(country), [country]);
  const hasPassword = Boolean(user?.email && isLoggedIn);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setPending(true);
    setError(null);
    try {
      const body: Record<string, unknown> = {
        name: name.trim(),
        city,
        country,
        language,
      };
      if (!isLoggedIn) body.id = user.id;
      if (hasPassword && newPassword) {
        body.currentPassword = currentPassword;
        body.newPassword = newPassword;
      }
      const res = await api<{ user: UserDTO }>("/api/me", {
        method: "PATCH",
        json: body,
      });

      /* Sync the app store with the saved profile. */
      const store = useAppStore.getState();
      if (isLoggedIn) {
        store.setAuthUser(res.user);
      } else {
        store.setUser(res.user.id, res.user.name);
        store.setLanguage(language);
      }
      /* Follow the profile location for the country-based feed. */
      if (res.user.country && res.user.country !== user.country) {
        store.setLocation(null, res.user.country);
      }
      queryClient.invalidateQueries({ queryKey: ["me"] });

      if (hasPassword && newPassword) {
        toast.success(t("profile.passwordChanged"));
      }
      toast.success(t("profile.saved"));
      onOpenChange(false);
    } catch (err) {
      if (err instanceof Error && /wrong_password/.test(err.message)) {
        setError(t("profile.passwordWrong"));
      } else {
        setError(t("profile.saveError"));
      }
    } finally {
      setPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-extrabold">
            <UserRound className="size-5 text-primary" /> {t("profile.title")}
          </DialogTitle>
          {user ? (
            <DialogDescription>
              {t("profile.memberSince", {
                date: new Date(user.createdAt).toLocaleDateString(),
              })}
            </DialogDescription>
          ) : null}
        </DialogHeader>

        {isLoading || !user ? (
          <div className="grid place-items-center py-10 text-muted-foreground">
            <Loader2 className="size-6 animate-spin" />
          </div>
        ) : (
          <form onSubmit={save} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="profile-name">{t("profile.name")}</Label>
              <Input
                id="profile-name"
                required
                minLength={2}
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-email">{t("profile.email")}</Label>
              <Input
                id="profile-email"
                type="email"
                value={userEmail ?? ""}
                disabled
                placeholder={t("profile.guest")}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>{t("profile.country")}</Label>
                <Select
                  value={country || undefined}
                  onValueChange={(v) => {
                    setCountry(v);
                    if (!citiesOf(v).includes(city)) setCity("");
                  }}
                >
                  <SelectTrigger className="w-full rounded-lg">
                    <SelectValue placeholder={t("profile.country")} />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    {ACTIVE_COUNTRIES.map((c) => (
                      <SelectItem key={c.code} value={c.name}>
                        {countryName(c.name, language)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>{t("profile.city")}</Label>
                {cityOptions.length > 0 ? (
                  <Select value={city || undefined} onValueChange={setCity}>
                    <SelectTrigger className="w-full rounded-lg">
                      <SelectValue placeholder={t("profile.city")} />
                    </SelectTrigger>
                    <SelectContent className="max-h-72">
                      {cityOptions.map((c) => (
                        <SelectItem key={c} value={c}>
                          {cityName(c, language)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Input
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder={t("profile.pickCity")}
                    maxLength={80}
                  />
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>{t("profile.language")}</Label>
              <Select value={language} onValueChange={(v) => setLanguage(v as Lang)}>
                <SelectTrigger className="w-full rounded-lg">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LANGUAGES.map((l) => (
                    <SelectItem key={l} value={l}>
                      {LANGUAGE_FLAGS[l]} {LANGUAGE_NAMES[l]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {hasPassword ? (
              <>
                <Separator />
                <p className="flex items-center gap-1.5 text-sm font-semibold">
                  <KeyRound className="size-4 text-primary" /> {t("profile.passwordSection")}
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="profile-current">{t("profile.currentPassword")}</Label>
                    <Input
                      id="profile-current"
                      type="password"
                      autoComplete="current-password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="profile-new">{t("profile.newPassword")}</Label>
                    <Input
                      id="profile-new"
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">{t("profile.passwordHint")}</p>
              </>
            ) : null}

            {error ? (
              <p role="alert" className="text-sm font-medium text-destructive">
                {error}
              </p>
            ) : null}

            <Button type="submit" disabled={pending} className="w-full rounded-full">
              {pending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              {t("common.save")}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
