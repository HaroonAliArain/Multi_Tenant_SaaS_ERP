import apiClient from "../../../api/client";

const resource = (path) => ({
  getAll: (params = {}) => apiClient.get(`/api/inventory/${path}`, { params }),
  getOne: (id) => apiClient.get(`/api/inventory/${path}/${encodeURIComponent(id)}`),
  create: (data) => apiClient.post(`/api/inventory/${path}`, data),
  update: (id, data) => apiClient.patch(`/api/inventory/${path}/${encodeURIComponent(id)}`, data),
  updateStatus: (id, status) => apiClient.patch(`/api/inventory/${path}/${encodeURIComponent(id)}/status`, { status }),
  remove: (id) => apiClient.delete(`/api/inventory/${path}/${encodeURIComponent(id)}`),
});

export const inventoryApi = {
  categories: resource("categories"),
  warehouses: resource("warehouses"),
  suppliers: resource("suppliers"),
  products: resource("products"),
  stocks: {
    ...resource("stocks"),
    updateReservedQuantity: (id, reservedQuantity) => apiClient.patch(
      `/api/inventory/stocks/${encodeURIComponent(id)}/reserved-quantity`,
      { reservedQuantity }
    ),
  },
  movements: {
    getAll: (params = {}) => apiClient.get("/api/inventory/stock-movements", { params }),
    create: (data) => apiClient.post("/api/inventory/stock-movements", data),
    remove: (id) => apiClient.delete(`/api/inventory/stock-movements/${encodeURIComponent(id)}`),
  },
  purchaseOrders: {
    ...resource("purchase-orders"),
  },
  getPurchaseOrderItems: (purchaseOrderId) => apiClient.get("/api/inventory/purchase-order-items", { params: { purchaseOrderId } }),
  createPurchaseOrderItem: (data) => apiClient.post("/api/inventory/purchase-order-items", data),
  updatePurchaseOrderItem: (id, data) => apiClient.patch(`/api/inventory/purchase-order-items/${encodeURIComponent(id)}`, data),
  deletePurchaseOrderItem: (id) => apiClient.delete(`/api/inventory/purchase-order-items/${encodeURIComponent(id)}`),
  getPurchaseOrderAttachments: (id) => apiClient.get(`/api/inventory/purchase-orders/${id}/attachments`),
  uploadPurchaseOrderAttachment: (id, formData) => apiClient.post(`/api/inventory/purchase-orders/${id}/attachments`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  }),
  updatePurchaseOrderStatus: (id, status) => apiClient.patch(`/api/inventory/purchase-orders/${id}/status`, { status }),
};
