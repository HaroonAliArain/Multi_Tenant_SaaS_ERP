import apiClient from "../../../api/client";

export const financeApi = {
  // Summary & Ledger
  getSummary: (params) => apiClient.get("/api/finance/summary", { params }),
  getReports: (params) => apiClient.get("/api/finance/reports", { params }),
  getTransactions: (params) => apiClient.get("/api/finance", { params }),
  getTransaction: (id) => apiClient.get(`/api/finance/${id}`),
  createTransaction: (data) => apiClient.post("/api/finance", data),
  updateTransaction: (id, data) => apiClient.patch(`/api/finance/${id}`, data),
  deleteTransaction: (id) => apiClient.delete(`/api/finance/${id}`),

  // Invoices
  getInvoices: (params) => apiClient.get("/api/finance/invoices", { params }),
  getInvoice: (id) => apiClient.get(`/api/finance/invoices/${id}`),
  createInvoice: (data) => apiClient.post("/api/finance/invoices", data),
  updateInvoice: (id, data) => apiClient.patch(`/api/finance/invoices/${id}`, data),
  deleteInvoice: (id) => apiClient.delete(`/api/finance/invoices/${id}`),
  sendInvoice: (id) => apiClient.post(`/api/finance/invoices/${id}/send`),
  markInvoicePaid: (id, paymentDetails = {}) => apiClient.patch(`/api/finance/invoices/${id}/paid`, paymentDetails),
  uploadInvoiceAttachment: (id, formData) => apiClient.post(`/api/finance/invoices/${id}/attachment`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  }),
  getInvoiceAttachment: (id) => apiClient.get(`/api/finance/invoices/${id}/attachment`),

  // Expenses
  getExpenses: (params) => apiClient.get("/api/finance/expenses", { params }),
  getExpense: (id) => apiClient.get(`/api/finance/expenses/${id}`),
  createExpense: (data) => apiClient.post("/api/finance/expenses", data),
  updateExpense: (id, data) => apiClient.patch(`/api/finance/expenses/${id}`, data),
  deleteExpense: (id) => apiClient.delete(`/api/finance/expenses/${id}`),
  uploadExpenseReceipt: (id, formData) => apiClient.post(`/api/finance/expenses/${id}/receipt`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  }),
  getExpenseReceipt: (id) => apiClient.get(`/api/finance/expenses/${id}/receipt`),
};
