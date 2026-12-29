import apiClient from "../../../api/client";

const unwrap = (response) => response?.data ?? response;

export const adminApi = {
  getDashboard: async () => unwrap(await apiClient.get("/api/admin/dashboard")),
  getAnalytics: async () => unwrap(await apiClient.get("/api/admin/analytics")),
  getTenants: async () => unwrap(await apiClient.get("/api/admin/tenants")),
  getTenant: async (tenantId) => unwrap(await apiClient.get(`/api/admin/tenants/${encodeURIComponent(tenantId)}`)),
  updateTenantStatus: async (tenantId, status) => unwrap(
    await apiClient.patch(`/api/admin/tenants/${encodeURIComponent(tenantId)}/status`, { status })
  ),
  updateTenantPlan: async (tenantId, plan) => unwrap(
    await apiClient.patch(`/api/admin/tenants/${encodeURIComponent(tenantId)}/plan`, { plan })
  ),
  activateCompany: async (tenantId) => unwrap(
    await apiClient.put(`/api/admin/companies/${encodeURIComponent(tenantId)}/activate`)
  ),
  deactivateCompany: async (tenantId) => unwrap(
    await apiClient.put(`/api/admin/companies/${encodeURIComponent(tenantId)}/deactivate`)
  ),
  getSubscriptions: async (params = {}) => unwrap(await apiClient.get("/api/admin/subscriptions", { params })),
  getPayments: async (params = {}) => unwrap(await apiClient.get("/api/admin/payments", { params })),
  getAuditLogs: async (params = {}) => unwrap(await apiClient.get("/api/admin/audit-logs", { params })),
  getPlans: async (params = {}) => unwrap(await apiClient.get("/api/admin/plans", { params })),
};
