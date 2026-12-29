import apiClient from "../../../api/client";

export const billingApi = {
  getPlans: () => apiClient.get("/api/subscriptions/plans"),
  getCurrent: () => apiClient.get("/api/subscriptions/current"),
  createCheckoutSession: (data) => apiClient.post("/api/subscriptions/checkout-session", data),
  sandboxUpgrade: (data) => apiClient.post("/api/subscriptions/sandbox-upgrade", data),
  cancelSubscription: () => apiClient.post("/api/subscriptions/cancel"),
  getHistory: () => apiClient.get("/api/subscriptions/history"),
};
