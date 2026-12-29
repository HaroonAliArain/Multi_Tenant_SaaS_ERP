import apiClient from "../../../api/client";

export const payrollApi = {
  getAll: async (params = {}) => apiClient.get("/api/payroll", { params }),
  getOne: async (id) => apiClient.get(`/api/payroll/${encodeURIComponent(id)}`),
  create: async (data) => apiClient.post("/api/payroll", data),
  run: async (data) => apiClient.post("/api/payroll/run", data),
  update: async (id, data) => apiClient.patch(`/api/payroll/${encodeURIComponent(id)}`, data),
  updateStatus: async (id, status) => apiClient.patch(
    `/api/payroll/${encodeURIComponent(id)}/status`,
    { status }
  ),
  remove: async (id) => apiClient.delete(`/api/payroll/${encodeURIComponent(id)}`),
};
