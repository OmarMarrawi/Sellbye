"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ChevronRight, SendHorizonal } from "lucide-react";
import { useAppStore } from "@/store/app-store";
import { useConversationDetail, useSendMessage } from "@/hooks/use-marketplace";
import {
  chatRoom,
  emitTyping,
  emitTypingStop,
  getChatSocket,
  joinChatRoom,
  leaveChatRoom,
} from "@/lib/chat-socket";
import { displayPrice } from "@/lib/currency";
import { useT } from "@/hooks/use-i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

function shortTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function ChatThread({
  conversationId,
  onBack,
}: {
  conversationId: string;
  onBack?: () => void;
}) {
  const { userId, userName, currency, navigate } = useAppStore();
  const t = useT();
  const detail = useConversationDetail(conversationId, userId);
  const sendMessage = useSendMessage(conversationId, userId);
  const [text, setText] = useState("");
  const [partnerTyping, setPartnerTyping] = useState<string | null>(null);
  const [waitingReply, setWaitingReply] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastTypingEmit = useRef(0);
  const typingClearRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const room = useMemo(() => chatRoom(conversationId), [conversationId]);
  const conversation = detail.data?.conversation;
  const messages = detail.data?.messages ?? [];
  const other = conversation?.otherUser;

  /* Join the room for live updates + typing indicators */
  useEffect(() => {
    joinChatRoom(room);
    const socket = getChatSocket();
    const onTyping = (p: { room: string; userId: string; name?: string }) => {
      if (p.room !== room || p.userId === userId) return;
      setPartnerTyping(p.name ?? "Someone");
      if (typingClearRef.current) clearTimeout(typingClearRef.current);
      typingClearRef.current = setTimeout(() => setPartnerTyping(null), 3500);
    };
    const onTypingStop = (p: { room: string; userId: string }) => {
      if (p.room !== room || p.userId === userId) return;
      setPartnerTyping(null);
    };
    socket?.on("typing", onTyping);
    socket?.on("typing-stop", onTypingStop);
    return () => {
      leaveChatRoom(room);
      socket?.off("typing", onTyping);
      socket?.off("typing-stop", onTypingStop);
      if (typingClearRef.current) clearTimeout(typingClearRef.current);
    };
  }, [room, userId]);

  /* Auto-scroll to the newest message */
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, waitingReply, partnerTyping]);

  const handleInput = (value: string) => {
    setText(value);
    const now = Date.now();
    if (now - lastTypingEmit.current > 1500 && userId) {
      lastTypingEmit.current = now;
      emitTyping(room, userId, userName ?? "Someone");
    }
  };

  const send = (e?: React.FormEvent) => {
    e?.preventDefault();
    const content = text.trim();
    if (!content || !userId || sendMessage.isPending) return;
    setText("");
    emitTypingStop(room, userId);
    if (other?.isDemoSeller) setWaitingReply(true);
    sendMessage.mutate(
      { content },
      {
        onSettled: () => setWaitingReply(false),
        onError: () => {
          setText(content);
        },
      },
    );
  };

  if (detail.isLoading) {
    return (
      <div className="flex h-full flex-col gap-3 p-4">
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-10 w-2/3 rounded-xl" />
        <Skeleton className="h-10 w-1/2 rounded-xl" />
        <Skeleton className="h-10 w-full rounded-xl" />
      </div>
    );
  }

  if (!conversation || !other) {
    return (
      <div className="grid h-full place-items-center p-8 text-center text-sm text-muted-foreground">
        {t("chats.unavailable")}
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Thread header */}
      <div className="flex items-center gap-3 border-b bg-card px-3 py-2.5">
        {onBack && (
          <Button
            variant="ghost"
            size="icon"
            className="size-8 shrink-0 rounded-full md:hidden"
            onClick={onBack}
            aria-label={t("chats.backAria")}
          >
            <ArrowLeft className="size-4.5 rtl:rotate-180" />
          </Button>
        )}
        <button
          onClick={() => navigate({ view: "detail", listingId: conversation.listing.id })}
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg text-start outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="size-10 shrink-0 overflow-hidden rounded-lg bg-muted">
            {conversation.listing.images[0] ? (
               
              <img
                src={conversation.listing.images[0]}
                alt=""
                className="size-full object-cover"
              />
            ) : null}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">
              {conversation.listing.title}
            </span>
            <span className="block text-xs font-bold text-primary">
              {conversation.listing.priceType === "free"
                ? t("card.free")
                : conversation.listing.priceType === "swap"
                  ? t("card.swap")
                  : displayPrice(
                      conversation.listing.price,
                      conversation.listing.currency,
                      conversation.listing.priceType,
                      currency,
                    )}
            </span>
          </span>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" />
        </button>
        <span className="hidden shrink-0 text-end sm:block">
          <span className="block text-sm font-semibold">{other.name}</span>
          <span className="flex items-center justify-end gap-1 text-[11px] text-muted-foreground">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            {other.isDemoSeller ? t("chats.repliesInstantly") : t("chats.online")}
          </span>
        </span>
      </div>

      {/* Messages */}
      <div
        ref={scrollRef}
        className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-muted/40 p-3 scrollbar-slim sm:p-4"
      >
        {messages.length === 0 && (
          <div className="grid h-full place-items-center text-center text-sm text-muted-foreground">
            <div>
              <p className="font-medium text-foreground">{t("chats.sayHello")}</p>
              <p className="mt-1">
                {t("chats.sayHelloHint")}
              </p>
            </div>
          </div>
        )}
        {messages.map((m) => {
          const mine = m.senderId === userId;
          return (
            <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
              <div
                className={cn(
                  "max-w-[78%] rounded-2xl px-3.5 py-2 text-sm leading-5 shadow-sm sm:max-w-[70%]",
                  mine
                    ? "rounded-ee-sm bg-primary text-primary-foreground"
                    : "rounded-es-sm border bg-card",
                )}
              >
                <p className="whitespace-pre-line break-words">{m.content}</p>
                <p
                  className={cn(
                    "mt-0.5 text-end text-[10px]",
                    mine ? "text-primary-foreground/70" : "text-muted-foreground",
                  )}
                >
                  {shortTime(m.createdAt)}
                </p>
              </div>
            </div>
          );
        })}

        {(waitingReply || partnerTyping) && (
          <div className="flex justify-start">
            <div className="flex items-center gap-1 rounded-2xl rounded-es-sm border bg-card px-4 py-3 shadow-sm">
              <span className="typing-dot size-1.5 rounded-full bg-muted-foreground" />
              <span className="typing-dot size-1.5 rounded-full bg-muted-foreground" />
              <span className="typing-dot size-1.5 rounded-full bg-muted-foreground" />
              <span className="ms-1.5 text-xs text-muted-foreground">
                {t("chats.typing", { name: partnerTyping ?? other.name })}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Composer */}
      <form onSubmit={send} className="flex items-center gap-2 border-t bg-background p-3">
        <Input
          value={text}
          onChange={(e) => handleInput(e.target.value)}
          onBlur={() => userId && emitTypingStop(room, userId)}
          placeholder={t("chats.placeholder")}
          className="h-11 flex-1 rounded-full bg-muted/60 border-transparent focus-visible:bg-background"
          aria-label={t("chats.placeholder")}
          maxLength={2000}
        />
        <Button
          type="submit"
          size="icon"
          className="size-11 shrink-0 rounded-full"
          disabled={!text.trim() || sendMessage.isPending}
          aria-label={t("chats.sendAria")}
        >
          <SendHorizonal className="size-4.5 rtl:-scale-x-100" />
        </Button>
      </form>
    </div>
  );
}
