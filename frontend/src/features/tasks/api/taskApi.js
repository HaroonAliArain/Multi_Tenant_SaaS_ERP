import apiClient from "../../../api/client";

export const taskApi = {
  getAll: (params = {}) => apiClient.get("/api/tasks", { params }),
  getById: (id) => apiClient.get(`/api/tasks/${id}`),
  create: (data) => apiClient.post("/api/tasks", data),
  update: (id, data) => apiClient.patch(`/api/tasks/${id}`, data),
  updateStatus: (id, status) => apiClient.patch(`/api/tasks/${id}/status`, { status }),
  remove: (id) => apiClient.delete(`/api/tasks/${id}`),
  addComment: (id, message) => apiClient.post(`/api/tasks/${id}/comments`, { message }),
  getTimeLogs: (id) => apiClient.get(`/api/tasks/${id}/time-logs`),
  logTime: (id, data) => apiClient.post(`/api/tasks/${id}/time-log`, data),
};
