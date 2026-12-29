import apiClient from "../../../api/client";

export const notificationApi = {
  getNotifications: () => apiClient.get("/api/notifications"),
  markAsRead: (id) => apiClient.patch(`/api/notifications/${id}/read`),
  deleteNotification: (id) => apiClient.delete(`/api/notifications/${id}`),
};
