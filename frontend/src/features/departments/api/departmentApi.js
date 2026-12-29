import apiClient from "../../../api/client";

export const departmentApi = {
  getDepartments: async () => {
    return apiClient.get("/api/departments");
  },

  getDepartment: async (id) => {
    return apiClient.get(`/api/departments/${id}`);
  },

  createDepartment: async (data) => {
    return apiClient.post("/api/departments", data);
  },

  updateDepartment: async (id, data) => {
    return apiClient.patch(`/api/departments/${id}`, data);
  },

  updateStatus: async (id, isActive) => {
    return apiClient.patch(`/api/departments/${id}/status`, {
      isActive: typeof isActive === "boolean" ? isActive : isActive === "active" || isActive === true,
    });
  },

  deleteDepartment: async (id) => {
    return apiClient.delete(`/api/departments/${id}`);
  },
};
