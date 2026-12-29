import apiClient from "../../../api/client";

export const profileApi = {
  getMyProfile: () => apiClient.get("/api/employees/me"),
  updateMyProfile: (data) => apiClient.put("/api/employees/me", data),
};
