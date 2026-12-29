import apiClient from "../../../api/client";

export const employeeApi = {
  getEmployees: async (params = {}) => {
    return apiClient.get("/api/employees", { params });
  },

  getEmployee: async (id) => {
    return apiClient.get(`/api/employees/${id}`);
  },

  createEmployee: async (data) => {
    return apiClient.post("/api/employees", data);
  },

  updateEmployee: async (id, data) => {
    return apiClient.put(`/api/employees/${id}`, data);
  },

  updateEmployeeStatus: async (id, status) => {
    return apiClient.patch(`/api/employees/${id}/status`, { status });
  },

  deleteEmployee: async (id) => {
    return apiClient.delete(`/api/employees/${id}`);
  },

  getDocuments: async (employeeId) => {
    return apiClient.get(`/api/employees/${employeeId}/documents`);
  },

  uploadDocument: async (employeeId, formData) => {
    return apiClient.post(`/api/employees/${employeeId}/documents`, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
  },

  getMyProfile: async () => {
    return apiClient.get("/api/employees/me");
  },

  updateMyProfile: async (data) => {
    return apiClient.put("/api/employees/me", data);
  },
};
