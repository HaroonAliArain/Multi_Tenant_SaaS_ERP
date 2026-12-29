import { io } from "socket.io-client";
import { useAuthStore } from "../stores/authStore";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_API_URL || "http://localhost:8080";

let socket = null;

const getAccessToken = () => useAuthStore.getState().accessToken;

export const getSocket = () => {
  const token = getAccessToken();
  if (!token) {
    disconnectSocket();
    return null;
  }

  if (socket?.connected) {
    return socket;
  }

  if (socket) {
    socket.auth = { token };
    if (!socket.connected) socket.connect();
    return socket;
  }

  socket = io(SOCKET_URL, {
    autoConnect: true,
    transports: ["websocket", "polling"],
    auth: { token },
    reconnection: true,
    reconnectionAttempts: 8,
    reconnectionDelay: 1500,
  });

  socket.on("connect_error", () => {
    // Keep REST polling as a fallback; ignore noisy reconnect failures.
  });

  return socket;
};

export const disconnectSocket = () => {
  if (!socket) return;
  socket.removeAllListeners();
  socket.disconnect();
  socket = null;
};

export const joinConversation = (conversationId) => {
  const active = getSocket();
  if (!active || !conversationId) return;
  active.emit("conversation:join", conversationId);
};

export const leaveConversation = (conversationId) => {
  const active = getSocket();
  if (!active || !conversationId) return;
  active.emit("conversation:leave", conversationId);
};

export const emitTyping = (conversationId, isTyping) => {
  const active = getSocket();
  if (!active || !conversationId) return;
  active.emit("conversation:typing", { conversationId, isTyping: Boolean(isTyping) });
};
