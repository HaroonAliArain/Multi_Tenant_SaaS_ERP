import apiClient from "../../../api/client";

export const attendanceApi = {
  checkIn: async () => apiClient.post("/api/attendance/check-in", {}),
  checkOut: async () => apiClient.put("/api/attendance/check-out", {}),
  getMine: async (params = {}) => apiClient.get("/api/attendance/my", { params }),
  getRecords: async (params = {}) => apiClient.get("/api/attendance", { params }),
  getReport: async (params = {}) => apiClient.get("/api/attendance/report", { params }),
};
