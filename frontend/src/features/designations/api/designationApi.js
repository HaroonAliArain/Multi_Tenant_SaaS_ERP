import apiClient from "../../../api/client";

export const designationApi = {
  getDesignations: async () => {
    return apiClient.get("/api/designations");
  },

  getDesignation: async (id) => {
    return apiClient.get(`/api/designations/${id}`);
  },

  createDesignation: async (data) => {
    return apiClient.post("/api/designations", data);
  },

  updateDesignation: async (id, data) => {
    return apiClient.patch(`/api/designations/${id}`, data);
  },

  updateStatus: async (id, isActive) => {
    return apiClient.patch(`/api/designations/${id}/status`, {
      isActive: typeof isActive === "boolean" ? isActive : isActive === "active" || isActive === true,
    });
  },

  deleteDesignation: async (id) => {
    return apiClient.delete(`/api/designations/${id}`);
  },
};
