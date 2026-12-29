import apiClient from "../../../api/client";

export const crmApi = {
  // Customers
  getCustomers: (params) => apiClient.get("/api/crm/customers", { params }),
  getCustomer: (id) => apiClient.get(`/api/crm/customers/${id}`),
  createCustomer: (data) => apiClient.post("/api/crm/customers", data),
  updateCustomer: (id, data) => apiClient.patch(`/api/crm/customers/${id}`, data),
  updateCustomerStatus: (id, status) => apiClient.patch(`/api/crm/customers/${id}/status`, { status }),
  deleteCustomer: (id) => apiClient.delete(`/api/crm/customers/${id}`),

  // Deals
  getDeals: (params) => apiClient.get("/api/crm/deals", { params }),
  getDeal: (id) => apiClient.get(`/api/crm/deals/${id}`),
  createDeal: (data) => apiClient.post("/api/crm/deals", data),
  updateDeal: (id, data) => apiClient.patch(`/api/crm/deals/${id}`, data),
  updateDealStatus: (id, stage) => apiClient.patch(`/api/crm/deals/${id}/status`, { stage }),
  deleteDeal: (id) => apiClient.delete(`/api/crm/deals/${id}`),

  // Follow-ups
  getFollowUps: (params) => apiClient.get("/api/crm/follow-ups", { params }),
  getFollowUp: (id) => apiClient.get(`/api/crm/follow-ups/${id}`),
  createFollowUp: (data) => apiClient.post("/api/crm/follow-ups", data),
  updateFollowUp: (id, data) => apiClient.patch(`/api/crm/follow-ups/${id}`, data),
  updateFollowUpStatus: (id, status) => apiClient.patch(`/api/crm/follow-ups/${id}/status`, { status }),
  deleteFollowUp: (id) => apiClient.delete(`/api/crm/follow-ups/${id}`),
};
