import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { z } from "zod";
import { mapConversation } from "@/lib/chat-service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const userId = req.nextUrl.searchParams.get("userId");
    if (!userId) {
      return NextResponse.json({ error: "userId required" }, { status: 400 });
    }

    const conversations = await db.conversation.findMany({
      where: { OR: [{ buyerId: userId }, { sellerId: userId }] },
      orderBy: { lastMessageAt: "desc" },
      include: {
        buyer: { select: { id: true, name: true, isDemoSeller: true } },
        seller: { select: { id: true, name: true, isDemoSeller: true } },
        listing: { select: { id: true, title: true, images: true, price: true, currency: true, priceType: true, status: true } },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
          include: { sender: { select: { id: true, name: true, isDemoSeller: true } } },
        },
      },
    });

    const items = await Promise.all(
      conversations.map(async (conv) => {
        const isBuyer = conv.buyerId === userId;
        const readAt = isBuyer ? conv.buyerReadAt : conv.sellerReadAt;
        const otherId = isBuyer ? conv.sellerId : conv.buyerId;
        const unreadCount = await db.message.count({
          where: {
            conversationId: conv.id,
            senderId: otherId,
            ...(readAt ? { createdAt: { gt: readAt } } : {}),
          },
        });
        return mapConversation(conv, userId, unreadCount);
      }),
    );

    return NextResponse.json({ items });
  } catch (error) {
    console.error("GET /api/conversations failed", error);
    return NextResponse.json({ error: "Could not load conversations" }, { status: 500 });
  }
}

const CreateSchema = z.object({
  listingId: z.string().min(1),
  buyerId: z.string().min(1),
});

/** Find-or-create the buyer/seller conversation for a listing. */
export async function POST(req: NextRequest) {
  try {
    const parsed = CreateSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }
    const { listingId, buyerId } = parsed.data;

    const listing = await db.listing.findUnique({ where: { id: listingId } });
    if (!listing || listing.status === "deleted") {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }
    if (listing.sellerId === buyerId) {
      return NextResponse.json(
        { error: "This is your own ad" },
        { status: 400 },
      );
    }
    const buyer = await db.user.findUnique({ where: { id: buyerId } });
    if (!buyer) {
      return NextResponse.json({ error: "Unknown user" }, { status: 400 });
    }

    const conversation = await db.conversation.upsert({
      where: { listingId_buyerId: { listingId, buyerId } },
      update: {},
      create: { listingId, buyerId, sellerId: listing.sellerId },
    });

    return NextResponse.json({ conversationId: conversation.id });
  } catch (error) {
    console.error("POST /api/conversations failed", error);
    return NextResponse.json({ error: "Could not open conversation" }, { status: 500 });
  }
}
