"use client";

import { Heart, Home, MessageCircle, Package, Plus } from "lucide-react";
import { useAppStore, type View } from "@/store/app-store";
import { useConversations } from "@/hooks/use-marketplace";
import { useT, type TKey } from "@/hooks/use-i18n";
import { cn } from "@/lib/utils";

const ITEMS: { view: View; labelKey: TKey; icon: typeof Home }[] = [
  { view: "home", labelKey: "nav.browse", icon: Home },
  { view: "chats", labelKey: "nav.chats", icon: MessageCircle },
  { view: "favorites", labelKey: "nav.favorites", icon: Heart },
  { view: "myads", labelKey: "nav.myAds", icon: Package },
];

export function BottomNav() {
  const { route, userId, navigate } = useAppStore();
  const t = useT();
  const { data: conversations } = useConversations(userId);
  const unread = (conversations ?? []).reduce((sum, c) => sum + c.unreadCount, 0);

  const left = ITEMS.slice(0, 2);
  const right = ITEMS.slice(2);

  const renderItem = (item: (typeof ITEMS)[number]) => {
    const Icon = item.icon;
    const active = route.view === item.view;
    const label = t(item.labelKey);
    return (
      <button
        key={item.view}
        onClick={() => navigate({ view: item.view })}
        className={cn(
          "relative flex h-14 flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors",
          active ? "text-primary" : "text-muted-foreground hover:text-foreground",
        )}
        aria-label={label}
        aria-current={active ? "page" : undefined}
      >
        <Icon className="size-5" />
        {label}
        {item.view === "chats" && unread > 0 && (
          <span className="absolute start-1/2 top-1.5 translate-x-4 rtl:-translate-x-4 grid min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
    );
  };

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      aria-label="Main navigation"
    >
      <div className="relative grid grid-cols-5">
        {left.map(renderItem)}
        <div className="flex items-end justify-center">
          <button
            onClick={() => navigate({ view: "post" })}
            className={cn(
              "-mt-5 grid size-13 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 transition active:scale-95",
              route.view === "post" && "ring-4 ring-primary/20",
            )}
            aria-label={t("nav.postAd")}
          >
            <Plus className="size-6" />
          </button>
        </div>
        {right.map(renderItem)}
        <span className="sr-only">{t("nav.postAd")}</span>
      </div>
    </nav>
  );
}
