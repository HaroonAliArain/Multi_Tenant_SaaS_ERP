import apiClient from "../../../api/client";

export const aiApi = {
  chat: (data) => apiClient.post("/api/ai/chat", data),
  generateReport: (data) => apiClient.post("/api/ai/generate-report", data),
  generateEmail: (data) => apiClient.post("/api/ai/generate-email", data),
  screenResume: (data) => apiClient.post("/api/ai/screen-resume", data),
  getAnalytics: () => apiClient.get("/api/ai/analytics"),
  search: (data) => apiClient.post("/api/ai/search", data),
};
