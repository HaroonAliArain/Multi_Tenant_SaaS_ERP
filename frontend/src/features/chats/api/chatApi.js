import apiClient from "../../../api/client";

export const chatApi = {
  getConversations: (params) => apiClient.get("/api/chats/conversations", { params }),
  getConversation: (id) => apiClient.get(`/api/chats/conversations/${id}`),
  createConversation: (data) => apiClient.post("/api/chats/conversations", data),
  getMessages: (conversationId, params) => apiClient.get(`/api/chats/conversations/${conversationId}/messages`, { params }),
  sendMessage: (conversationId, data) => apiClient.post(`/api/chats/conversations/${conversationId}/messages`, data),
  markAsRead: (messageId) => apiClient.patch(`/api/chats/messages/${messageId}/read`),
  deleteConversation: (conversationId) => apiClient.delete(`/api/chats/conversations/${conversationId}`),
  getTeamMembers: () => apiClient.get("/api/chats/team-members"),
};
