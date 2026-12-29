import apiClient from "../../../api/client";

export const leaveApi = {
  getMine: async () => apiClient.get("/api/leaves/my"),
  getAll: async (params = {}) => apiClient.get("/api/leaves", { params }),
  apply: async (data) => apiClient.post("/api/leaves", data),
  cancel: async (id) => apiClient.patch(`/api/leaves/${encodeURIComponent(id)}/cancel`, {}),
  approve: async (id, approvalNote) => apiClient.patch(
    `/api/leaves/${encodeURIComponent(id)}/approve`,
    approvalNote ? { approvalNote } : {}
  ),
  reject: async (id, approvalNote) => apiClient.patch(
    `/api/leaves/${encodeURIComponent(id)}/reject`,
    approvalNote ? { approvalNote } : {}
  ),
};
