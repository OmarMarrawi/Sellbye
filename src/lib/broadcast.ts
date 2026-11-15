/**
 * Fire-and-forget broadcast to the realtime chat mini-service (port 3003).
 * The Next.js API routes stay the source of truth (SQLite); this only pushes
 * live events to connected browser clients. Failures are silently ignored so
 * the app keeps working when the chat service is offline.
 */
export async function broadcastToRoom(
  room: string,
  event: string,
  data: unknown,
): Promise<void> {
  try {
    await fetch("http://127.0.0.1:3003/emit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ room, event, data }),
      signal: AbortSignal.timeout(1500),
    });
  } catch {
    // chat-service offline -> ignore, clients fall back to polling/refetch
  }
}

export function conversationRoom(conversationId: string): string {
  return `conv:${conversationId}`;
}

export function userRoom(userId: string): string {
  return `user:${userId}`;
}
