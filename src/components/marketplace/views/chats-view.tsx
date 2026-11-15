"use client";

import { useEffect } from "react";
import { MessageCircle } from "lucide-react";
import { useAppStore } from "@/store/app-store";
import { useConversations } from "@/hooks/use-marketplace";
import { chatRoom, joinChatRoom, leaveChatRoom } from "@/lib/chat-socket";
import { timeAgo } from "@/lib/format";
import { useT } from "@/hooks/use-i18n";
import type { Lang } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ChatThread } from "../chat-thread";
import { cn } from "@/lib/utils";

export function ChatsView({ conversationId }: { conversationId?: string }) {
  const { userId, userName, language, navigate, back, route } = useAppStore();
  const t = useT();
  const { data: conversations, isLoading } = useConversations(userId);

  /* Join rooms for all conversations so live messages update the list */
  useEffect(() => {
    if (!conversations) return;
    const rooms = conversations.map((c) => chatRoom(c.id));
    rooms.forEach(joinChatRoom);
    return () => rooms.forEach(leaveChatRoom);
  }, [conversations]);

  const open = (id: string) => {
    if (id === route.conversationId) return;
    navigate({ view: "chats", conversationId: id });
  };

  const list = (
    <div className={cn("flex min-h-0 flex-col md:w-96 md:shrink-0 md:border-e", conversationId && "hidden md:flex")}>
      <div className="border-b bg-card px-4 py-3">
        <h1 className="text-lg font-bold">{t("chats.title")}</h1>
        <p className="text-xs text-muted-foreground">
          {t("chats.subtitle")}
        </p>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-2 scrollbar-slim">
        {isLoading ? (
          <div className="space-y-2 p-1">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full rounded-xl" />
            ))}
          </div>
        ) : (conversations ?? []).length === 0 ? (
          <div className="grid place-items-center px-6 py-16 text-center">
            <MessageCircle className="mb-3 size-10 text-muted-foreground" />
            <p className="font-semibold">{t("chats.emptyTitle")}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("chats.emptyHint")}
            </p>
            <Button
              className="mt-4 rounded-full"
              onClick={() => navigate({ view: "home" })}
            >
              {t("chats.browse")}
            </Button>
          </div>
        ) : (
          <ul className="space-y-1">
            {(conversations ?? []).map((c) => (
              <li key={c.id}>
                <button
                  onClick={() => open(c.id)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl p-2.5 text-start transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    c.id === conversationId && "bg-muted",
                  )}
                >
                  <span className="size-12 shrink-0 overflow-hidden rounded-lg bg-muted">
                    {c.listing.images[0] ? (
                      <img src={c.listing.images[0]} alt="" className="size-full object-cover" />
                    ) : null}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-sm font-semibold">{c.otherUser.name}</span>
                      <span className="shrink-0 text-[10px] text-muted-foreground">
                        {timeAgo(c.lastMessageAt, language as Lang)}
                      </span>
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {c.listing.title}
                    </span>
                    <span className={cn(
                      "mt-0.5 block truncate text-xs",
                      c.unreadCount > 0 ? "font-semibold text-foreground" : "text-muted-foreground",
                    )}>
                      {c.lastMessage
                        ? `${c.lastMessage.senderId === userId ? t("chats.you") : ""}${c.lastMessage.content}`
                        : t("chats.newConversation")}
                    </span>
                  </span>
                  {c.unreadCount > 0 && (
                    <span className="grid min-w-5 shrink-0 place-items-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white">
                      {c.unreadCount}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );

  return (
    <div className="mx-auto flex h-[calc(100dvh-7.25rem)] w-full max-w-7xl overflow-hidden border-x bg-card md:h-[calc(100dvh-4rem)] md:py-0">
      {list}
      {conversationId ? (
        <div className="min-w-0 flex-1">
          <ChatThread
            conversationId={conversationId}
            onBack={() => {
              if (route.conversationId) navigate({ view: "chats" });
              else back();
            }}
          />
        </div>
      ) : (
        <div className="hidden min-w-0 flex-1 flex-col items-center justify-center gap-2 p-8 text-center text-muted-foreground md:flex">
          <MessageCircle className="size-10" />
          <p className="font-medium text-foreground">{t("chats.selectTitle")}</p>
          <p className="max-w-xs text-sm">
            {t("chats.selectHint")}
          </p>
        </div>
      )}
    </div>
  );
}
