import { io, type Socket } from "socket.io-client";

/**
 * Singleton socket.io connection to the realtime chat mini-service.
 * Always routed through the gateway with XTransformPort, never a direct port.
 */
let socket: Socket | null = null;

export function getChatSocket(): Socket | null {
  if (typeof window === "undefined") return null;
  if (!socket) {
    socket = io("/?XTransformPort=3003", {
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: 20,
      reconnectionDelay: 1500,
      timeout: 8000,
    });
  }
  return socket;
}

export function chatRoom(conversationId: string): string {
  return `conv:${conversationId}`;
}

export function chatUserRoom(userId: string): string {
  return `user:${userId}`;
}

export function joinChatRoom(room: string) {
  getChatSocket()?.emit("join", { room });
}

export function leaveChatRoom(room: string) {
  getChatSocket()?.emit("leave", { room });
}

export function emitTyping(room: string, userId: string, name: string) {
  getChatSocket()?.emit("typing", { room, userId, name });
}

export function emitTypingStop(room: string, userId: string) {
  getChatSocket()?.emit("typing-stop", { room, userId });
}
