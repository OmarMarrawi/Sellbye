import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { mapConversation } from "@/lib/chat-service";
import { resolveActor } from "@/lib/auth";
import { enforceRateLimit } from "@/lib/http";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  const limited = enforceRateLimit(req, "conversation-read", 600, 60_000);
  if (limited) return limited;
  try {
    const { id } = await params;
    const actor = resolveActor(req, req.nextUrl.searchParams.get("viewerId"));
    if (!actor.ok) {
      return NextResponse.json({ error: actor.error }, { status: actor.status });
    }
    const viewerId = actor.userId;

    const conv = await db.conversation.findUnique({
      where: { id },
      include: {
        buyer: { select: { id: true, name: true, isDemoSeller: true } },
        seller: { select: { id: true, name: true, isDemoSeller: true } },
        listing: { select: { id: true, title: true, images: true, price: true, currency: true, priceType: true, status: true } },
      },
    });
    if (!conv) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }
    if (conv.buyerId !== viewerId && conv.sellerId !== viewerId) {
      return NextResponse.json({ error: "Not a participant" }, { status: 403 });
    }

    // Mark as read for this viewer.
    const now = new Date();
    await db.conversation.update({
      where: { id },
      data: conv.buyerId === viewerId ? { buyerReadAt: now } : { sellerReadAt: now },
    });

    const messages = await db.message.findMany({
      where: { conversationId: id },
      orderBy: { createdAt: "asc" },
      include: { sender: { select: { id: true, name: true, isDemoSeller: true } } },
    });

    const conversation = mapConversation(conv, viewerId, 0);
    return NextResponse.json({
      conversation,
      messages: messages.map((m) => ({
        id: m.id,
        conversationId: m.conversationId,
        senderId: m.senderId,
        senderName: m.sender.name,
        content: m.content,
        createdAt: m.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("GET /api/conversations/[id] failed", error);
    return NextResponse.json({ error: "Could not load conversation" }, { status: 500 });
  }
}
