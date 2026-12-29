"use client";

import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { RefreshCcw, TriangleAlert } from "lucide-react";
import { detectBrowserLanguage, loadPrefs, useAppStore } from "@/store/app-store";
import { useBootstrapUser } from "@/hooks/use-marketplace";
import { useT } from "@/hooks/use-i18n";
import { api } from "@/lib/api-client";
import { RTL_LANGUAGES, isLang } from "@/lib/i18n";
import { chatUserRoom, getChatSocket, joinChatRoom } from "@/lib/chat-socket";
import { Header } from "./header";
import { Footer } from "./footer";
import { BottomNav } from "./bottom-nav";
import { HomeView } from "./views/home-view";
import { SearchView } from "./views/search-view";
import { ListingDetail } from "./views/listing-detail";
import { PostAdView } from "./views/post-ad-view";
import { ChatsView } from "./views/chats-view";
import { FavoritesView } from "./views/favorites-view";
import { MyAdsView } from "./views/my-ads-view";
import { Button } from "@/components/ui/button";
import { BrandMark } from "./brand";
import type { UserDTO } from "@/lib/types";

export function MarketplaceApp() {
  const ready = useAppStore((s) => s.ready);
  const userId = useAppStore((s) => s.userId);
  const language = useAppStore((s) => s.language);
  const route = useAppStore((s) => s.route);
  const t = useT();
  const [failed, setFailed] = useState(false);

  const bootstrap = useBootstrapUser();
  const queryClient = useQueryClient();
  const startedRef = useRef(false);
  const attemptsRef = useRef(0);

  /* Apply language + text direction to the document (Arabic = RTL). */
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = RTL_LANGUAGES.includes(language) ? "rtl" : "ltr";
  }, [language]);

  /* Bootstrap: session first, demo identity as fallback. */
  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    const prefs = loadPrefs();
    const hasLocationPref =
      prefs.location !== undefined || prefs.locationCountry !== undefined;

    /* Apply persisted preferences before the network round trip.
       Ohne gespeicherte Wahl entscheidet die Browsersprache (ar oder de). */
    if (prefs.language && isLang(prefs.language)) {
      useAppStore.getState().setLanguage(prefs.language);
    } else {
      useAppStore.getState().setLanguage(detectBrowserLanguage());
    }
    if (prefs.currency) {
      // EUR was removed from the selectable currencies - migrate to USD.
      useAppStore.getState().setCurrency(prefs.currency === "EUR" ? "USD" : prefs.currency);
    }
    if (hasLocationPref) {
      useAppStore
        .getState()
        .setLocation(prefs.location ?? null, prefs.locationCountry ?? null);
    }

    const applyUser = (user: UserDTO, loggedIn: boolean) => {
      if (loggedIn) {
        useAppStore.getState().setAuthUser(user);
      } else {
        useAppStore.getState().setUser(user.id, user.name);
      }
      /* Reihenfolge: gespeicherte Wahl auf diesem Geraet > Profilsprache >
         Browsersprache. Die Browsersprache steht schon vor dem Netzaufruf. */
      if (!prefs.language && user.language && isLang(user.language)) {
        useAppStore.getState().setLanguage(user.language);
      } else if (!prefs.language) {
        useAppStore.getState().setLanguage(detectBrowserLanguage());
      }
      // Country-based feed: users without a manually picked location see
      // ALL ads of their profile country by default (city via picker/search).
      if (!hasLocationPref && !prefs.locationTouched && user.country) {
        useAppStore.getState().setLocation(null, user.country);
      }
      useAppStore.getState().setReady(true);
    };

    const demoRun = () => {
      bootstrap
        .mutateAsync({ id: prefs.userId })
        .then((user) => applyUser(user, false))
        .catch(() => {
          attemptsRef.current += 1;
          if (attemptsRef.current < 4) {
            setTimeout(demoRun, 1500 * attemptsRef.current);
          } else {
            setFailed(true);
          }
        });
    };

    /* 1) Try the real session (registration/login). */
    api<{ user: UserDTO }>("/api/me")
      .then((res) => applyUser(res.user, true))
      .catch(() => {
        /* 2) Not signed in - fall back to the guest demo identity. */
        demoRun();
      });
  }, []);

  /* Realtime: join personal room, sync chat events into the query cache */
  useEffect(() => {
    if (!userId) return;
    joinChatRoom(chatUserRoom(userId));
    const socket = getChatSocket();
    if (!socket) return;

    const onMessage = (payload: { conversationId?: string }) => {
      if (payload?.conversationId) {
        queryClient.invalidateQueries({ queryKey: ["messages", payload.conversationId] });
      }
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    };
    const onConversationsUpdated = () => {
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    };

    socket.on("message", onMessage);
    socket.on("conversations-updated", onConversationsUpdated);
    return () => {
      socket.off("message", onMessage);
      socket.off("conversations-updated", onConversationsUpdated);
    };
  }, [userId, queryClient]);

  if (failed) {
    return (
      <div className="grid min-h-screen place-items-center bg-muted/30 p-6 text-center">
        <div>
          <TriangleAlert className="mx-auto mb-3 size-10 text-amber-500" />
          <p className="font-semibold">{t("app.errorTitle")}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("app.errorHint")}
          </p>
          <Button className="mt-4 rounded-full" onClick={() => window.location.reload()}>
            <RefreshCcw className="size-4" /> {t("app.reload")}
          </Button>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="relative grid min-h-screen place-items-center overflow-hidden bg-background">
        <div aria-hidden="true" className="aurora" />
        <div className="relative flex flex-col items-center gap-4">
          <span className="relative grid place-items-center">
            <span className="absolute size-16 animate-ping rounded-2xl bg-primary/20" />
            <BrandMark className="size-12 animate-pulse" />
          </span>
          <p className="text-sm font-medium text-muted-foreground">
            {t("app.loading")}
          </p>
        </div>
      </div>
    );
  }

  const view = (() => {
    switch (route.view) {
      case "search":
        return <SearchView />;
      case "detail":
        return <ListingDetail listingId={route.listingId} />;
      case "post":
        return <PostAdView />;
      case "chats":
        return <ChatsView conversationId={route.conversationId} />;
      case "favorites":
        return <FavoritesView />;
      case "myads":
        return <MyAdsView />;
      default:
        return <HomeView />;
    }
  })();

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      {/* key on the view route so every navigation replays the enter animation */}
      <main key={route.view + ("listingId" in route ? route.listingId : "")} className="flex-1 animate-in-view">
        {view}
      </main>
      <Footer />
      <BottomNav />
    </div>
  );
}
