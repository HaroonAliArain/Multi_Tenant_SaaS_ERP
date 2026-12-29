import apiClient from "../../../api/client";

export const authApi = {
  login: async (credentials) => {
    return apiClient.post("/api/auth/login", credentials);
  },

  registerTenant: async (data) => {
    return apiClient.post("/api/tenant/register", data);
  },

  logout: async (refreshToken) => {
    try {
      return await apiClient.post("/api/auth/logout", { refreshToken });
    } catch {
      // Graceful local cleanup even if server session is already purged
      return { success: true };
    }
  },

  getMe: async () => {
    return apiClient.get("/api/auth/me");
  },

  forgotPassword: async (email) => {
    return apiClient.post("/api/auth/forgot-password", { email });
  },

  resetPassword: async ({ token, newPassword }) => {
    return apiClient.post("/api/auth/reset-password", { token, newPassword });
  },

  acceptInvite: async ({ token, name, password, tenantId, firstName, lastName }) => {
    return apiClient.post("/api/auth/accept-invite", {
      token,
      tenantId,
      password,
      firstName: firstName || name?.split?.(" ")?.[0] || name,
      lastName: lastName || name?.split?.(" ")?.slice(1).join(" ") || "",
    });
  },

  inviteEmployee: async ({ email, role, departmentId, designationId, firstName, lastName }) => {
    return apiClient.post("/api/auth/invite", {
      email,
      role,
      departmentId,
      designationId,
      firstName,
      lastName,
    });
  },

  listInvites: async () => apiClient.get("/api/auth/invites"),

  cancelInvite: async (id) => apiClient.delete(`/api/auth/invites/${encodeURIComponent(id)}`),

  adminLogin: async (credentials) => {
    return apiClient.post("/api/admin/login", credentials);
  },

  startMfaEnrollment: async ({ accountType, challengeToken }) => {
    const prefix = accountType === "admin" ? "/api/admin" : "/api/auth";
    return apiClient.post(`${prefix}/mfa/enroll/start`, {}, {
      headers: { Authorization: `Bearer ${challengeToken}` },
    });
  },

  verifyMfaEnrollment: async ({ accountType, challengeToken, code }) => {
    const prefix = accountType === "admin" ? "/api/admin" : "/api/auth";
    return apiClient.post(`${prefix}/mfa/enroll/verify`, { code }, {
      headers: { Authorization: `Bearer ${challengeToken}` },
    });
  },

  verifyMfaLogin: async ({ accountType, challengeToken, code }) => {
    const prefix = accountType === "admin" ? "/api/admin" : "/api/auth";
    return apiClient.post(`${prefix}/mfa/verify`, { code }, {
      headers: { Authorization: `Bearer ${challengeToken}` },
    });
  },
};
