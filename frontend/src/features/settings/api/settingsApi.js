import apiClient from "../../../api/client";

export const settingsApi = {
  get: () => apiClient.get("/api/tenant/settings"),
  update: (data) => apiClient.patch("/api/tenant/settings", data),
};
