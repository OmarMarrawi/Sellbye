import { db } from "@/lib/db";
import { broadcastToRoom, conversationRoom, userRoom } from "@/lib/broadcast";
import { fallbackSellerReply, generateSellerReply } from "@/lib/ai";
import { parseImages } from "@/lib/dto";
import type {
  Currency,
  ListingStatus,
  MessageDTO,
  PriceType,
  ConversationListItemDTO,
} from "@/lib/types";

type Sender = { id: string; name: string; isDemoSeller: boolean };

function toMessageDTO(message: {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  createdAt: Date;
}, senderName: string): MessageDTO {
  return {
    id: message.id,
    conversationId: message.conversationId,
    senderId: message.senderId,
    senderName,
    content: message.content,
    createdAt: message.createdAt.toISOString(),
  };
}

type ConversationRow = {
  id: string;
  buyerId: string;
  sellerId: string;
  buyerReadAt: Date | null;
  sellerReadAt: Date | null;
  lastMessageAt: Date;
  buyer: Sender;
  seller: Sender;
  listing: {
    id: string;
    title: string;
    images: string;
    price: number;
    currency: string;
    priceType: string;
    status: string;
  };
  messages?: { content: string; createdAt: Date; sender: Sender }[];
};

export function mapConversation(
  conv: ConversationRow,
  viewerId: string,
  unreadCount: number,
): ConversationListItemDTO {
  const isBuyer = conv.buyerId === viewerId;
  const other = isBuyer ? conv.seller : conv.buyer;
  const last = conv.messages?.[0];
  return {
    id: conv.id,
    viewerRole: isBuyer ? "buyer" : "seller",
    otherUser: { id: other.id, name: other.name, isDemoSeller: other.isDemoSeller },
    listing: {
      id: conv.listing.id,
      title: conv.listing.title,
      images: parseImages(conv.listing.images),
      price: conv.listing.price,
      currency: conv.listing.currency as Currency,
      priceType: conv.listing.priceType as PriceType,
      status: conv.listing.status as ListingStatus,
    },
    lastMessage: last
      ? {
          id: `last-${conv.id}`,
          conversationId: conv.id,
          senderId: last.sender.id,
          senderName: last.sender.name,
          content: last.content,
          createdAt: last.createdAt.toISOString(),
        }
      : null,
    unreadCount,
    lastMessageAt: conv.lastMessageAt.toISOString(),
  };
}

/**
 * Persist a chat message, broadcast it to the conversation room, and — when the
 * seller is a demo seller — generate an instant in-character AI reply.
 */
export async function postMessage(
  conversationId: string,
  senderId: string,
  content: string,
): Promise<{ message: MessageDTO; reply: MessageDTO | null }> {
  const conv = await db.conversation.findUnique({
    where: { id: conversationId },
    include: {
      buyer: { select: { id: true, name: true, isDemoSeller: true } },
      seller: { select: { id: true, name: true, isDemoSeller: true } },
      listing: { select: { id: true, title: true, price: true, currency: true, city: true, sellerId: true } },
    },
  });
  if (!conv) throw new Error("Conversation not found");
  if (senderId !== conv.buyerId && senderId !== conv.sellerId) {
    throw new Error("Not a participant of this conversation");
  }

  const sender = senderId === conv.buyerId ? conv.buyer : conv.seller;
  const now = new Date();

  const message = await db.message.create({
    data: { conversationId, senderId, content },
  });
  await db.conversation.update({
    where: { id: conversationId },
    data: {
      lastMessageAt: now,
      ...(senderId === conv.buyerId ? { buyerReadAt: now } : { sellerReadAt: now }),
    },
  });

  const payload = toMessageDTO(message, sender.name);
  await broadcastToRoom(conversationRoom(conversationId), "message", {
    conversationId,
    message: payload,
  });
  await broadcastToRoom(userRoom(conv.buyerId), "conversations-updated", { conversationId });
  await broadcastToRoom(userRoom(conv.sellerId), "conversations-updated", { conversationId });

  let reply: MessageDTO | null = null;
  const other = senderId === conv.buyerId ? conv.seller : conv.buyer;

  if (senderId === conv.buyerId && other.isDemoSeller) {
    const ctx = {
      sellerName: other.name,
      listingTitle: conv.listing.title,
      price: conv.listing.price,
      currency: conv.listing.currency as Currency,
      city: conv.listing.city,
      buyerMessage: content,
    };

    const historyRows = await db.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: "desc" },
      take: 8,
    });
    const history = historyRows
      .reverse()
      .map((m) => ({
        role: (m.senderId === conv.buyerId ? "user" : "assistant") as "user" | "assistant",
        content: m.content,
      }));

    const aiReply = (await generateSellerReply(ctx, history)) ?? fallbackSellerReply(ctx);
    const replyMessage = await db.message.create({
      data: { conversationId, senderId: other.id, content: aiReply },
    });
    await db.conversation.update({
      where: { id: conversationId },
      data: { lastMessageAt: new Date(), sellerReadAt: new Date() },
    });
    reply = toMessageDTO(replyMessage, other.name);
    await broadcastToRoom(conversationRoom(conversationId), "message", {
      conversationId,
      message: reply,
    });
  }

  return { message: payload, reply };
}
