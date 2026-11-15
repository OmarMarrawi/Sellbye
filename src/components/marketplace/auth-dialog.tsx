"use client";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, LogIn, Mail, ShieldCheck, UserRound } from "lucide-react";
import { api } from "@/lib/api-client";
import { useT } from "@/hooks/use-i18n";
import { loadPrefs, useAppStore } from "@/store/app-store";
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
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export type AuthMode = "login" | "register";

interface AuthDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialMode: AuthMode;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthDialog({ open, onOpenChange, initialMode }: AuthDialogProps) {
  const t = useT();
  const queryClient = useQueryClient();
  const uiLanguage = useAppStore((s) => s.language);

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setError(null);
      setPassword("");
      setConfirm("");
    }
  }, [open, initialMode]);

  const applyUser = (user: UserDTO, created: boolean) => {
    useAppStore.getState().setAuthUser(user);
    // Country feed default: without a manually picked location, a signed-in
    // user sees all ads from their profile country.
    const prefs = loadPrefs();
    if (user.country && !prefs.locationTouched) {
      useAppStore.getState().setLocation(null, user.country);
    }
    queryClient.invalidateQueries();
    toast.success(
      created
        ? t("auth.accountCreated", { name: user.name })
        : t("auth.welcome", { name: user.name }),
    );
    onOpenChange(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!EMAIL_RE.test(email.trim())) {
      setError(t("auth.error.emailInvalid"));
      return;
    }
    if (mode === "register") {
      if (name.trim().length < 2) {
        setError(t("auth.error.nameRequired"));
        return;
      }
      if (password.length < 8) {
        setError(t("auth.error.passwordShort"));
        return;
      }
      if (password !== confirm) {
        setError(t("auth.error.passwordMismatch"));
        return;
      }
    }

    setPending(true);
    try {
      if (mode === "login") {
        const res = await api<{ user: UserDTO }>("/api/auth/login", {
          method: "POST",
          json: { email: email.trim(), password },
        });
        applyUser(res.user, false);
      } else {
        const res = await api<{ user: UserDTO }>("/api/auth/register", {
          method: "POST",
          json: {
            name: name.trim(),
            email: email.trim(),
            password,
            // Keep the language the visitor is currently browsing in.
            language: uiLanguage,
          },
        });
        applyUser(res.user, true);
      }
    } catch (err) {
      const code = err instanceof Error && /email_in_use/.test(err.message)
        ? "email_in_use"
        : err instanceof Error && /invalid/.test(err.message)
          ? "invalid"
          : "server";
      if (code === "email_in_use") setError(t("auth.error.emailInUse"));
      else if (code === "invalid") setError(t("auth.error.invalid"));
      else setError(t("common.error"));
    } finally {
      setPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-lg font-extrabold">
            {mode === "login" ? t("auth.loginTitle") : t("auth.registerTitle")}
          </DialogTitle>
          <DialogDescription>
            {mode === "login" ? t("auth.loginSubtitle") : t("auth.registerSubtitle")}
          </DialogDescription>
        </DialogHeader>

        <Tabs value={mode} onValueChange={(v) => { setMode(v as AuthMode); setError(null); }}>
          <TabsList className="grid w-full grid-cols-2 rounded-full">
            <TabsTrigger value="login" className="rounded-full">
              {t("auth.loginBtn")}
            </TabsTrigger>
            <TabsTrigger value="register" className="rounded-full">
              {t("auth.registerBtn")}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="login">
            <form onSubmit={submit} className="space-y-3 pt-1">
              <div className="space-y-1.5">
                <Label htmlFor="login-email">{t("auth.email")}</Label>
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="login-password">{t("auth.password")}</Label>
                <Input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              {error ? (
                <p role="alert" className="text-sm font-medium text-destructive">
                  {error}
                </p>
              ) : null}
              <Button type="submit" disabled={pending} className="w-full rounded-full">
                {pending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <LogIn className="size-4" />
                )}
                {pending ? t("auth.loginPending") : t("auth.loginBtn")}
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="register">
            <form onSubmit={submit} className="space-y-3 pt-1">
              <div className="space-y-1.5">
                <Label htmlFor="reg-name">{t("auth.name")}</Label>
                <Input
                  id="reg-name"
                  required
                  minLength={2}
                  maxLength={60}
                  placeholder={t("auth.name")}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reg-email">{t("auth.email")}</Label>
                <Input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="reg-password">{t("auth.password")}</Label>
                  <Input
                    id="reg-password"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reg-confirm">{t("auth.confirmPassword")}</Label>
                  <Input
                    id="reg-confirm"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                  />
                </div>
              </div>
              {error ? (
                <p role="alert" className="text-sm font-medium text-destructive">
                  {error}
                </p>
              ) : null}
              <Button type="submit" disabled={pending} className="w-full rounded-full">
                {pending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <UserRound className="size-4" />
                )}
                {pending ? t("auth.registerPending") : t("auth.registerBtn")}
              </Button>
            </form>
          </TabsContent>
        </Tabs>

        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Separator className="flex-1" />
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {t("auth.or")}
            </span>
            <Separator className="flex-1" />
          </div>
          <div className="rounded-xl border border-dashed bg-muted/40 p-3 text-center">
            <p className="flex items-center justify-center gap-1.5 text-sm font-semibold">
              <ShieldCheck className="size-4 text-primary" /> {t("auth.guestTitle")}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{t("auth.guestHint")}</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-2 rounded-full"
              onClick={() => onOpenChange(false)}
            >
              <Mail className="size-3.5" /> {t("auth.guestBtn")}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
