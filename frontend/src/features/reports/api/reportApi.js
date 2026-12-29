import apiClient from "../../../api/client";

export const reportApi = {
  attendance: (params = {}) => apiClient.get("/api/reports/attendance", { params }),
  leave: (params = {}) => apiClient.get("/api/reports/leave", { params }),
  payroll: (params = {}) => apiClient.get("/api/reports/payroll", { params }),
  employees: (params = {}) => apiClient.get("/api/reports/employees", { params }),
  projects: (params = {}) => apiClient.get("/api/reports/projects", { params }),
  finance: (params = {}) => apiClient.get("/api/reports/finance", { params }),
  inventory: (params = {}) => apiClient.get("/api/reports/inventory", { params }),
  recruitment: (params = {}) => apiClient.get("/api/reports/recruitment", { params }),
};
