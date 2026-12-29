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
          "relative flex h-14 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors duration-200",
          active ? "text-[oklch(0.78_0.17_68)]" : "text-primary-foreground/60 hover:text-primary-foreground",
        )}
        aria-label={label}
        aria-current={active ? "page" : undefined}
      >
        {/* Active pill slides in behind the icon; the icon lifts slightly. */}
        <span
          aria-hidden="true"
          className={cn(
            "absolute top-1.5 h-8 w-14 rounded-full bg-white/10 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
            active ? "scale-100 opacity-100" : "scale-75 opacity-0",
          )}
        />
        <Icon
          className={cn(
            "relative size-5 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]",
            active ? "-translate-y-0.5 scale-105" : "group-hover:scale-105",
          )}
        />
        {label}
        {item.view === "chats" && unread > 0 && (
          <span className="absolute start-1/2 top-1 translate-x-4 grid min-w-4 animate-pulse place-items-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white shadow-[0_0_0_2px_var(--background)] rtl:-translate-x-4">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
    );
  };

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-primary text-primary-foreground shadow-[0_-8px_24px_oklch(0.29_0.032_254/18%)] md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      aria-label={t("nav.mainAria")}
    >
      <div className="relative grid grid-cols-5">
        {left.map(renderItem)}
        <div className="flex items-end justify-center">
          <button
            onClick={() => navigate({ view: "post" })}
            className={cn(
              "-mt-6 grid size-14 place-items-center rounded-full bg-[var(--highlight)] text-[oklch(0.24_0.02_250)] shadow-[0_6px_18px_oklch(0.72_0.16_88/45%)] transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-105 active:scale-95",
              route.view === "post" && "ring-4 ring-[var(--highlight)]/40",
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
