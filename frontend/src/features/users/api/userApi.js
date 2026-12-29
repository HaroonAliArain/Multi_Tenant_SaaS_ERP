import apiClient from "../../../api/client";

export const userApi = {
  getAll: (params = {}) => apiClient.get("/api/users", { params }),
  getOne: (id) => apiClient.get(`/api/users/${encodeURIComponent(id)}`),
  create: (data) => apiClient.post("/api/users", data),
  update: (id, data) => apiClient.patch(`/api/users/${encodeURIComponent(id)}`, data),
  updateStatus: (id, isActive) => apiClient.patch(
    `/api/users/${encodeURIComponent(id)}/status`,
    { isActive: Boolean(isActive) }
  ),
  remove: (id) => apiClient.delete(`/api/users/${encodeURIComponent(id)}`),
};
