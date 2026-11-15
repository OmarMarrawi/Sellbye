import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { postMessage } from "@/lib/chat-service";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

const SendSchema = z.object({
  senderId: z.string().min(1),
  content: z.string().trim().min(1).max(2000),
});

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const parsed = SendSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid message" }, { status: 400 });
    }
    const result = await postMessage(id, parsed.data.senderId, parsed.data.content);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not send message";
    const status = message.includes("not found")
      ? 404
      : message.includes("participant")
        ? 403
        : 500;
    console.error("POST /api/conversations/[id]/messages failed", error);
    return NextResponse.json({ error: message }, { status });
  }
}
