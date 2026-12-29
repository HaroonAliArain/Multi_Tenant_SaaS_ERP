import { useCallback, useEffect, useState } from "react";
import {
  FileText,
  DollarSign,
  TrendingDown,
  TrendingUp,
  Plus,
  RefreshCw,
  Send,
  CheckCircle,
  Upload,
  Receipt,
  Download,
  Trash2,
} from "lucide-react";
import { financeApi } from "../api/financeApi";
import { Alert } from "../../../components/common/Alert";
import { Badge } from "../../../components/common/Badge";
import { Button } from "../../../components/common/Button";
import { ConfirmDialog } from "../../../components/common/ConfirmDialog";
import { Input } from "../../../components/common/Input";
import { Modal } from "../../../components/common/Modal";
import { Skeleton } from "../../../components/common/Skeleton";
import { formatCurrency, formatDate } from "../../../utils/formatters";

import { useAuthStore } from "../../../stores/authStore";

const getPayload = (res) => res?.data ?? res;

export function FinancePage() {
  const user = useAuthStore((state) => state.user);
  const isOwner = (user?.role || "").toLowerCase() === "company_owner" || (user?.role || "").toLowerCase() === "super_admin";

  const [activeTab, setActiveTab] = useState("overview");
  const [summary, setSummary] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Invoice Modal State
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [isSubmittingInvoice, setIsSubmittingInvoice] = useState(false);
  const [invoiceForm, setInvoiceForm] = useState({
    invoiceNumber: `INV-${Date.now().toString().slice(-6)}`,
    customerName: "",
    customerEmail: "",
    issueDate: new Date().toISOString().slice(0, 10),
    dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    currency: "PKR",
    tax: 0,
    notes: "",
    items: [{ description: "Standard Consultation & Services", quantity: 1, unitPrice: 27900 }],
  });

  // Expense Modal State
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [isSubmittingExpense, setIsSubmittingExpense] = useState(false);
  const [expenseForm, setExpenseForm] = useState({
    category: "Office Supplies",
    description: "",
    amount: "",
    currency: "PKR",
    expenseDate: new Date().toISOString().slice(0, 10),
    paymentMethod: "bank_transfer",
    reference: "",
    status: "paid",
    notes: "",
  });

  // Receipt Upload State
  const [receiptTarget, setReceiptTarget] = useState(null);
  const [receiptFile, setReceiptFile] = useState(null);
  const [isUploadingReceipt, setIsUploadingReceipt] = useState(false);
  const [isOpeningReceipt, setIsOpeningReceipt] = useState(false);
  const [invoiceAttachTarget, setInvoiceAttachTarget] = useState(null);
  const [invoiceAttachFile, setInvoiceAttachFile] = useState(null);
  const [isUploadingInvoiceAttach, setIsUploadingInvoiceAttach] = useState(false);
  const [isOpeningInvoiceAttach, setIsOpeningInvoiceAttach] = useState(false);

  // Selected Invoice Preview Modal
  const [previewInvoice, setPreviewInvoice] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isLedgerEditOpen, setIsLedgerEditOpen] = useState(false);
  const [editingLedger, setEditingLedger] = useState(null);
  const [isSavingLedger, setIsSavingLedger] = useState(false);
  const [ledgerForm, setLedgerForm] = useState({
    type: "expense",
    category: "",
    description: "",
    amount: "",
    date: new Date().toISOString().slice(0, 10),
    status: "completed",
  });

  const loadData = useCallback(async () => {
    if (!isOwner) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError("");
    try {
      const [sumRes, invRes, expRes, txRes] = await Promise.allSettled([
        financeApi.getSummary(),
        financeApi.getInvoices({ limit: 50 }),
        financeApi.getExpenses({ limit: 50 }),
        financeApi.getTransactions({ limit: 50 }),
      ]);

      if (sumRes.status === "fulfilled") {
        setSummary(getPayload(sumRes.value));
      }
      if (invRes.status === "fulfilled") {
        const invData = getPayload(invRes.value);
        setInvoices(Array.isArray(invData) ? invData : invData?.items || invData?.invoices || []);
      }
      if (expRes.status === "fulfilled") {
        const expData = getPayload(expRes.value);
        setExpenses(Array.isArray(expData) ? expData : expData?.items || expData?.expenses || []);
      }
      if (txRes.status === "fulfilled") {
        const txData = getPayload(txRes.value);
        setTransactions(Array.isArray(txData) ? txData : txData?.items || txData?.transactions || []);
      }
    } catch (err) {
      setError(err?.message || "Failed to load financial records.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Invoice Handlers
  const handleItemChange = (index, field, value) => {
    const updated = [...invoiceForm.items];
    updated[index] = {
      ...updated[index],
      [field]: field === "description" ? value : Number(value) || 0,
    };
    setInvoiceForm({ ...invoiceForm, items: updated });
  };

  const handleAddItem = () => {
    setInvoiceForm({
      ...invoiceForm,
      items: [...invoiceForm.items, { description: "", quantity: 1, unitPrice: 0 }],
    });
  };

  const handleRemoveItem = (index) => {
    if (invoiceForm.items.length === 1) return;
    setInvoiceForm({
      ...invoiceForm,
      items: invoiceForm.items.filter((_, i) => i !== index),
    });
  };

  const invoiceSubtotal = invoiceForm.items.reduce(
    (sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0),
    0
  );
  const invoiceTaxAmount = (invoiceSubtotal * (Number(invoiceForm.tax) || 0)) / 100;
  const invoiceTotal = invoiceSubtotal + invoiceTaxAmount;

  const handleCreateInvoice = async (e) => {
    e.preventDefault();
    setIsSubmittingInvoice(true);
    setError("");
    try {
      await financeApi.createInvoice({
        ...invoiceForm,
        tax: Number(invoiceForm.tax) || 0,
        items: invoiceForm.items.map((i) => ({
          description: i.description.trim(),
          quantity: Number(i.quantity),
          unitPrice: Number(i.unitPrice),
        })),
      });
      setNotice("Invoice created successfully.");
      setIsInvoiceModalOpen(false);
      setInvoiceForm({
        invoiceNumber: `INV-${Date.now().toString().slice(-6)}`,
        customerName: "",
        customerEmail: "",
        issueDate: new Date().toISOString().slice(0, 10),
        dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
        currency: "PKR",
        tax: 0,
        notes: "",
        items: [{ description: "Standard Consultation & Services", quantity: 1, unitPrice: 27900 }],
      });
      loadData();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to create invoice.");
    } finally {
      setIsSubmittingInvoice(false);
    }
  };

  const handleMarkPaid = async (invoiceId) => {
    try {
      await financeApi.markInvoicePaid(invoiceId);
      setNotice("Invoice marked as paid.");
      loadData();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to mark invoice as paid.");
    }
  };

  const handleSendInvoice = async (invoiceId) => {
    try {
      await financeApi.sendInvoice(invoiceId);
      setNotice("Invoice sent to client email.");
      loadData();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to send invoice.");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setError("");
    try {
      if (deleteTarget.type === "invoice") {
        await financeApi.deleteInvoice(deleteTarget.id);
        setNotice("Invoice deleted.");
      } else if (deleteTarget.type === "expense") {
        await financeApi.deleteExpense(deleteTarget.id);
        setNotice("Expense deleted.");
      } else if (deleteTarget.type === "transaction") {
        await financeApi.deleteTransaction(deleteTarget.id);
        setNotice("Ledger transaction deleted.");
      }
      setDeleteTarget(null);
      if (previewInvoice && (previewInvoice._id || previewInvoice.id) === deleteTarget.id) {
        setPreviewInvoice(null);
      }
      await loadData();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to delete record.");
    } finally {
      setIsDeleting(false);
    }
  };

  const openLedgerEdit = (tx) => {
    setEditingLedger(tx);
    setLedgerForm({
      type: tx.type || "expense",
      category: tx.category || "",
      description: tx.description || "",
      amount: tx.amount != null ? String(tx.amount) : "",
      date: tx.date ? String(tx.date).slice(0, 10) : new Date().toISOString().slice(0, 10),
      status: tx.status || "completed",
    });
    setIsLedgerEditOpen(true);
  };

  const saveLedgerEdit = async (e) => {
    e.preventDefault();
    if (!editingLedger) return;
    setIsSavingLedger(true);
    setError("");
    try {
      await financeApi.updateTransaction(editingLedger._id || editingLedger.id, {
        type: ledgerForm.type,
        category: ledgerForm.category.trim(),
        description: ledgerForm.description.trim() || undefined,
        amount: Number(ledgerForm.amount) || 0,
        transactionDate: ledgerForm.date,
      });
      setNotice("Ledger transaction updated.");
      setIsLedgerEditOpen(false);
      setEditingLedger(null);
      await loadData();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to update ledger entry.");
    } finally {
      setIsSavingLedger(false);
    }
  };

  // Expense Handlers
  const handleCreateExpense = async (e) => {
    e.preventDefault();
    setIsSubmittingExpense(true);
    setError("");
    try {
      await financeApi.createExpense({
        ...expenseForm,
        amount: Number(expenseForm.amount),
      });
      setNotice("Expense logged successfully.");
      setIsExpenseModalOpen(false);
      setExpenseForm({
        category: "Office Supplies",
        description: "",
        amount: "",
        currency: "PKR",
        expenseDate: new Date().toISOString().slice(0, 10),
        paymentMethod: "bank_transfer",
        reference: "",
        status: "paid",
        notes: "",
      });
      loadData();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to log expense.");
    } finally {
      setIsSubmittingExpense(false);
    }
  };

  const handleUploadReceipt = async (e) => {
    e.preventDefault();
    if (!receiptFile || !receiptTarget) return;
    setIsUploadingReceipt(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("receipt", receiptFile);
      await financeApi.uploadExpenseReceipt(receiptTarget._id || receiptTarget.id, formData);
      setNotice("Receipt uploaded to Cloudinary successfully.");
      setReceiptTarget(null);
      setReceiptFile(null);
      loadData();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to upload receipt.");
    } finally {
      setIsUploadingReceipt(false);
    }
  };

  const openInvoiceAttachment = async (inv) => {
    const id = inv._id || inv.id;
    setIsOpeningInvoiceAttach(true);
    setError("");
    try {
      if (inv.attachmentUrl || inv.attachment?.downloadUrl || inv.attachment?.url) {
        window.open(
          inv.attachmentUrl || inv.attachment.downloadUrl || inv.attachment.url,
          "_blank",
          "noopener,noreferrer"
        );
        return;
      }
      const res = await financeApi.getInvoiceAttachment(id);
      const data = getPayload(res);
      const url = data?.downloadUrl || data?.url || data?.attachment?.downloadUrl;
      if (url) window.open(url, "_blank", "noopener,noreferrer");
      else setError("Invoice attachment URL was not returned.");
    } catch (err) {
      setError(err?.message || "Could not open invoice attachment.");
    } finally {
      setIsOpeningInvoiceAttach(false);
    }
  };

  const handleUploadInvoiceAttachment = async (e) => {
    e.preventDefault();
    if (!invoiceAttachFile || !invoiceAttachTarget) return;
    setIsUploadingInvoiceAttach(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("attachment", invoiceAttachFile);
      await financeApi.uploadInvoiceAttachment(
        invoiceAttachTarget._id || invoiceAttachTarget.id,
        formData
      );
      setNotice("Invoice attachment uploaded.");
      setInvoiceAttachTarget(null);
      setInvoiceAttachFile(null);
      loadData();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to upload invoice attachment.");
    } finally {
      setIsUploadingInvoiceAttach(false);
    }
  };

  // Calculations for summary fallback
  const totalRevenue = summary?.totalIncome ?? invoices
    .filter((inv) => inv.status === "paid")
    .reduce((sum, inv) => sum + (inv.totalAmount || inv.subtotal || 0), 0);

  const totalExpenseVal = summary?.totalExpenses ?? expenses
    .reduce((sum, exp) => sum + (exp.amount || 0), 0);

  const pendingReceivables = invoices
    .filter((inv) => inv.status === "sent" || inv.status === "pending")
    .reduce((sum, inv) => sum + (inv.totalAmount || inv.subtotal || 0), 0);

  const netCashflow = totalRevenue - totalExpenseVal;

  if (!isOwner) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-10 text-center max-w-xl mx-auto my-12 space-y-3">
        <DollarSign className="w-10 h-10 mx-auto text-slate-400" />
        <h2 className="text-base font-bold text-slate-900">Financial Ledger Restricted</h2>
        <p className="text-xs text-slate-500 leading-relaxed">
          The unified general ledger, invoice billing, and expenditure records are restricted to the Company Owner role.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-lg font-semibold text-slate-900 tracking-tight">Finance</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Invoices, expenses, and ledger.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {activeTab === "expenses" ? (
            <Button variant="primary" size="sm" onClick={() => setIsExpenseModalOpen(true)}>
              <Plus className="w-3.5 h-3.5 mr-1" />
              Record Expense
            </Button>
          ) : (
            <>
              <Button variant="secondary" size="sm" onClick={() => setIsExpenseModalOpen(true)}>
                <Plus className="w-3.5 h-3.5 mr-1" />
                Expense
              </Button>
              <Button variant="primary" size="sm" onClick={() => setIsInvoiceModalOpen(true)}>
                <Plus className="w-3.5 h-3.5 mr-1" />
                New Invoice
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Notifications */}
      {error && <Alert type="error" message={error} onClose={() => setError("")} />}
      {notice && <Alert type="success" message={notice} onClose={() => setNotice("")} />}

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Total Income", value: formatCurrency(totalRevenue), sub: "Settled invoices" },
          { label: "Total Expenses", value: formatCurrency(totalExpenseVal), sub: "Recorded outlays" },
          { label: "Net Cashflow", value: formatCurrency(netCashflow), sub: netCashflow >= 0 ? "Positive margin" : "Negative margin" },
          { label: "Unpaid Invoices", value: formatCurrency(pendingReceivables), sub: "Pending settlement" },
        ].map((m, idx) => (
          <div key={idx} className="surface-card p-3">
            <span className="text-[11px] font-medium text-slate-400 block">{m.label}</span>
            <span className="text-lg font-semibold text-slate-900 font-mono block mt-1">{m.value}</span>
            <span className="text-[11px] text-slate-400 block mt-0.5">{m.sub}</span>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200">
        <nav className="flex space-x-6">
          {[
            { id: "overview", label: "General Ledger" },
            { id: "invoices", label: `Invoices (${invoices.length})` },
            { id: "expenses", label: `Expenses (${expenses.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`pb-3 text-xs font-medium border-b-2 transition-colors ${
                activeTab === tab.id
                  ? "border-slate-900 text-slate-900 font-semibold"
                  : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Loading Skeleton */}
      {isLoading && (
        <div className="space-y-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      )}

      {/* Tab 1: General Ledger / Transactions */}
      {!isLoading && activeTab === "overview" && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800">Unified Transaction Journal</span>
            <span className="text-xs text-slate-500">{transactions.length} records</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate- border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5">Type</th>
                  <th className="px-4 py-2.5">Category / Desc</th>
                  <th className="px-4 py-2.5">Reference</th>
                  <th className="px-4 py-2.5 text-right">Amount</th>
                  <th className="px-4 py-2.5 text-center">Status</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                      No journal transactions recorded yet. Create an invoice or log an expense.
                    </td>
                  </tr>
                ) : (
                  transactions.map((tx) => (
                    <tr key={tx._id || tx.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 text-slate-600">{formatDate(tx.date || tx.transactionDate || tx.createdAt)}</td>
                      <td className="px-4 py-2.5">
                        <Badge variant={tx.type === "income" ? "success" : "danger"}>
                          {tx.type}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 font-medium text-slate-900">{tx.category || tx.description}</td>
                      <td className="px-4 py-2.5 text-slate-500 font-mono text-[11px]">{tx.reference || "N/A"}</td>
                      <td className={`px-4 py-2.5 text-right font-semibold ${tx.type === "income" ? "text-emerald-700" : "text-rose-700"}`}>
                        {tx.type === "income" ? "+" : "-"}{formatCurrency(tx.amount, tx.currency || "PKR")}
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <Badge variant={tx.status === "completed" || tx.status === "paid" ? "success" : "warning"}>
                          {tx.status || "completed"}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 text-right space-x-1 whitespace-nowrap">
                        <Button size="xs" variant="secondary" onClick={() => openLedgerEdit(tx)}>Edit</Button>
                        <Button
                          size="xs"
                          variant="outline"
                          onClick={() => setDeleteTarget({
                            type: "transaction",
                            id: tx._id || tx.id,
                            name: tx.category || tx.description || "transaction",
                          })}
                          leftIcon={<Trash2 className="w-3 h-3" />}
                        >
                          Delete
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Invoices */}
      {!isLoading && activeTab === "invoices" && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800">Accounts Receivable (Invoices)</span>
            <Button size="xs" variant="primary" onClick={() => setIsInvoiceModalOpen(true)}>
              <Plus className="w-3 h-3 mr-1" /> New Invoice
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate- border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-2.5">Invoice #</th>
                  <th className="px-4 py-2.5">Client</th>
                  <th className="px-4 py-2.5">Issue Date</th>
                  <th className="px-4 py-2.5">Due Date</th>
                  <th className="px-4 py-2.5 text-right">Total</th>
                  <th className="px-4 py-2.5 text-center">Status</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                      No invoices found. Generate an invoice to bill customers.
                    </td>
                  </tr>
                ) : (
                  invoices.map((inv) => (
                    <tr key={inv._id || inv.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-mono font-medium text-slate-900">{inv.invoiceNumber}</td>
                      <td className="px-4 py-2.5">
                        <div className="font-medium text-slate-900">{inv.customerName}</div>
                        <div className="text-[11px] text-slate-400">{inv.customerEmail}</div>
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">{formatDate(inv.issueDate)}</td>
                      <td className="px-4 py-2.5 text-slate-600">{formatDate(inv.dueDate)}</td>
                      <td className="px-4 py-2.5 text-right font-semibold text-slate-900">
                        {formatCurrency(inv.totalAmount || inv.subtotal || 0, inv.currency || "PKR")}
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <Badge
                          variant={
                            inv.status === "paid"
                              ? "success"
                              : inv.status === "sent"
                              ? "info"
                              : inv.status === "overdue"
                              ? "danger"
                              : "warning"
                          }
                        >
                          {inv.status || "draft"}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 text-right space-x-1.5 whitespace-nowrap">
                        <Button
                          variant="secondary"
                          size="xs"
                          onClick={() => setPreviewInvoice(inv)}
                        >
                          View
                        </Button>
                        {(inv.attachmentUrl || inv.attachment?.publicId || inv.attachment?.downloadUrl) && (
                          <Button
                            variant="secondary"
                            size="xs"
                            disabled={isOpeningInvoiceAttach}
                            onClick={() => openInvoiceAttachment(inv)}
                          >
                            <Download className="w-3 h-3 mr-1" /> File
                          </Button>
                        )}
                        <Button
                          variant="secondary"
                          size="xs"
                          onClick={() => setInvoiceAttachTarget(inv)}
                        >
                          <Upload className="w-3 h-3 mr-1" /> Attach
                        </Button>
                        {inv.status !== "paid" && (
                          <>
                            <Button
                              variant="secondary"
                              size="xs"
                              onClick={() => handleSendInvoice(inv._id || inv.id)}
                            >
                              <Send className="w-3 h-3 mr-1" /> Send
                            </Button>
                            <Button
                              variant="primary"
                              size="xs"
                              onClick={() => handleMarkPaid(inv._id || inv.id)}
                            >
                              <CheckCircle className="w-3 h-3 mr-1" /> Mark Paid
                            </Button>
                          </>
                        )}
                        <Button
                          variant="outline"
                          size="xs"
                          title="Delete invoice"
                          onClick={() =>
                            setDeleteTarget({
                              type: "invoice",
                              id: inv._id || inv.id,
                              name: inv.invoiceNumber,
                            })
                          }
                          leftIcon={<Trash2 className="w-3 h-3" />}
                        >
                          Delete
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Expenses */}
      {!isLoading && activeTab === "expenses" && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800">Accounts Payable & Expenditures</span>
            <Button size="xs" variant="primary" onClick={() => setIsExpenseModalOpen(true)}>
              <Plus className="w-3 h-3 mr-1" /> Record Expense
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate- border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5">Category</th>
                  <th className="px-4 py-2.5">Description</th>
                  <th className="px-4 py-2.5">Method</th>
                  <th className="px-4 py-2.5 text-right">Amount</th>
                  <th className="px-4 py-2.5 text-center">Receipt</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {expenses.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                      No expenses logged yet.
                    </td>
                  </tr>
                ) : (
                  expenses.map((exp) => (
                    <tr key={exp._id || exp.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 text-slate-600">{formatDate(exp.expenseDate)}</td>
                      <td className="px-4 py-2.5 font-medium text-slate-900">{exp.category}</td>
                      <td className="px-4 py-2.5 text-slate-700">{exp.description}</td>
                      <td className="px-4 py-2.5 capitalize text-slate-600">{exp.paymentMethod?.replace(/_/g, " ")}</td>
                      <td className="px-4 py-2.5 text-right font-semibold text-rose-700">
                        {formatCurrency(exp.amount, exp.currency || "PKR")}
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        {(exp.receiptUrl || exp.receipt?.publicId || exp.receipt?.downloadUrl) ? (
                          <button
                            type="button"
                            disabled={isOpeningReceipt}
                            onClick={async () => {
                              const id = exp._id || exp.id;
                              setIsOpeningReceipt(true);
                              try {
                                if (exp.receiptUrl || exp.receipt?.downloadUrl) {
                                  window.open(exp.receiptUrl || exp.receipt.downloadUrl, "_blank", "noopener,noreferrer");
                                  return;
                                }
                                const res = await financeApi.getExpenseReceipt(id);
                                const data = getPayload(res);
                                const url = data?.downloadUrl || data?.url;
                                if (url) window.open(url, "_blank", "noopener,noreferrer");
                                else setError("Receipt URL was not returned.");
                              } catch (err) {
                                setError(err?.message || "Could not open expense receipt.");
                              } finally {
                                setIsOpeningReceipt(false);
                              }
                            }}
                            className="inline-flex items-center text-[11px] text-blue-600 hover:underline disabled:opacity-50"
                          >
                            <Receipt className="w-3 h-3 mr-1" /> View Receipt
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400">None</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right space-x-1 whitespace-nowrap">
                        <Button
                          variant="secondary"
                          size="xs"
                          onClick={() => setReceiptTarget(exp)}
                        >
                          <Upload className="w-3 h-3 mr-1" /> Attach
                        </Button>
                        <Button
                          variant="outline"
                          size="xs"
                          title="Delete expense"
                          onClick={() =>
                            setDeleteTarget({
                              type: "expense",
                              id: exp._id || exp.id,
                              name: exp.description || exp.category,
                            })
                          }
                          leftIcon={<Trash2 className="w-3 h-3" />}
                        >
                          Delete
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Invoice Creation Modal */}
      <Modal
        isOpen={isInvoiceModalOpen}
        onClose={() => setIsInvoiceModalOpen(false)}
        title="Create New Invoice"
        size="lg"
      >
        <form onSubmit={handleCreateInvoice} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Invoice Number"
              value={invoiceForm.invoiceNumber}
              onChange={(e) => setInvoiceForm({ ...invoiceForm, invoiceNumber: e.target.value })}
              required
            />
            <Input
              label="Issue Date"
              type="date"
              value={invoiceForm.issueDate}
              onChange={(e) => setInvoiceForm({ ...invoiceForm, issueDate: e.target.value })}
              required
            />
            <Input
              label="Due Date"
              type="date"
              value={invoiceForm.dueDate}
              onChange={(e) => setInvoiceForm({ ...invoiceForm, dueDate: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Client Name / Business"
              value={invoiceForm.customerName}
              onChange={(e) => setInvoiceForm({ ...invoiceForm, customerName: e.target.value })}
              placeholder="Acme Global Ltd"
              required
            />
            <Input
              label="Client Billing Email"
              type="email"
              value={invoiceForm.customerEmail}
              onChange={(e) => setInvoiceForm({ ...invoiceForm, customerEmail: e.target.value })}
              placeholder="billing@acmeglobal.com"
              required
            />
          </div>

          {/* Line Items */}
          <div className="space-y-2 pt-2 border-t border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-800 uppercase tracking-wider text-[11px]">
                Line Items
              </span>
              <Button type="button" size="xs" variant="secondary" onClick={handleAddItem}>
                <Plus className="w-3 h-3 mr-1" /> Add Row
              </Button>
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {invoiceForm.items.map((item, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Description"
                    value={item.description}
                    onChange={(e) => handleItemChange(idx, "description", e.target.value)}
                    className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-slate-800"
                    required
                  />
                  <input
                    type="number"
                    min="1"
                    placeholder="Qty"
                    value={item.quantity}
                    onChange={(e) => handleItemChange(idx, "quantity", e.target.value)}
                    className="w-16 px-2 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900 text-center focus:outline-none focus:border-slate-800"
                    required
                  />
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Unit Price"
                    value={item.unitPrice}
                    onChange={(e) => handleItemChange(idx, "unitPrice", e.target.value)}
                    className="w-24 px-2 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900 text-right focus:outline-none focus:border-slate-800"
                    required
                  />
                  <span className="text-xs font-semibold text-slate-700 w-20 text-right">
                    {formatCurrency((item.quantity || 0) * (item.unitPrice || 0))}
                  </span>
                  {invoiceForm.items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(idx)}
                      className="text-slate- hover:text-rose-600 text-xs px-1"
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-200">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Tax Percentage (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={invoiceForm.tax}
                onChange={(e) => setInvoiceForm({ ...invoiceForm, tax: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-slate-800"
              />
            </div>
            <div className="bg-slate-50 p-3 rounded text-right space-y-1">
              <div className="text-xs text-slate-500">Subtotal: {formatCurrency(invoiceSubtotal)}</div>
              <div className="text-xs text-slate-500">Tax: {formatCurrency(invoiceTaxAmount)}</div>
              <div className="text-sm font-bold text-slate-900">Total: {formatCurrency(invoiceTotal)}</div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setIsInvoiceModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={isSubmittingInvoice}>
              {isSubmittingInvoice ? "Saving..." : "Generate Invoice"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Expense Modal */}
      <Modal
        isOpen={isExpenseModalOpen}
        onClose={() => setIsExpenseModalOpen(false)}
        title="Record Operating Expense"
        size="md"
      >
        <form onSubmit={handleCreateExpense} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <select
                value={expenseForm.category}
                onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-slate-800"
              >
                <option value="Office Supplies">Office Supplies</option>
                <option value="Rent & Utilities">Rent & Utilities</option>
                <option value="Software & Subscriptions">Software & Subscriptions</option>
                <option value="Travel & Transport">Travel & Transport</option>
                <option value="Professional Services">Professional Services</option>
                <option value="Marketing & Ads">Marketing & Ads</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <Input
              label="Amount"
              type="number"
              step="0.01"
              min="0.01"
              placeholder="450.00"
              value={expenseForm.amount}
              onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
              required
            />
          </div>

          <Input
            label="Description"
            placeholder="e.g. Annual cloud hosting server cluster"
            value={expenseForm.description}
            onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Expense Date"
              type="date"
              value={expenseForm.expenseDate}
              onChange={(e) => setExpenseForm({ ...expenseForm, expenseDate: e.target.value })}
              required
            />
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Payment Method</label>
              <select
                value={expenseForm.paymentMethod}
                onChange={(e) => setExpenseForm({ ...expenseForm, paymentMethod: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-slate-800"
              >
                <option value="bank_transfer">Bank Transfer</option>
                <option value="card">Credit / Debit Card</option>
                <option value="cash">Cash</option>
                <option value="cheque">Cheque</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <Input
            label="Reference / Voucher #"
            placeholder="e.g. TX-99210"
            value={expenseForm.reference}
            onChange={(e) => setExpenseForm({ ...expenseForm, reference: e.target.value })}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setIsExpenseModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={isSubmittingExpense}>
              {isSubmittingExpense ? "Logging..." : "Log Expense"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Receipt Upload Modal */}
      <Modal
        isOpen={Boolean(receiptTarget)}
        onClose={() => setReceiptTarget(null)}
        title="Upload Receipt Attachment"
        size="sm"
      >
        <form onSubmit={handleUploadReceipt} className="space-y-3">
          <p className="text-xs text-slate-500">
            Attach invoice receipt or proof of payment for: <strong>{receiptTarget?.description}</strong>
          </p>
          <input
            type="file"
            accept="image/*,application/pdf"
            onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
            className="w-full text-xs text-slate-700 file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-slate-900 file:text-white hover:file:bg-slate-800"
            required
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setReceiptTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={isUploadingReceipt || !receiptFile}>
              {isUploadingReceipt ? "Uploading..." : "Save Receipt"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Invoice Attachment Upload Modal */}
      <Modal
        isOpen={Boolean(invoiceAttachTarget)}
        onClose={() => setInvoiceAttachTarget(null)}
        title="Upload Invoice Attachment"
        size="sm"
      >
        <form onSubmit={handleUploadInvoiceAttachment} className="space-y-3">
          <p className="text-xs text-slate-500">
            Attach supporting file for invoice <strong>{invoiceAttachTarget?.invoiceNumber}</strong>
          </p>
          <input
            type="file"
            accept="image/*,application/pdf"
            onChange={(e) => setInvoiceAttachFile(e.target.files?.[0] || null)}
            className="w-full text-xs text-slate-700 file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-slate-900 file:text-white hover:file:bg-slate-800"
            required
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setInvoiceAttachTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={isUploadingInvoiceAttach || !invoiceAttachFile}>
              {isUploadingInvoiceAttach ? "Uploading..." : "Save Attachment"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Invoice Detail / Print Preview Modal */}
      {previewInvoice && (
        <Modal
          isOpen={Boolean(previewInvoice)}
          onClose={() => setPreviewInvoice(null)}
          title={`Invoice ${previewInvoice.invoiceNumber}`}
          size="lg"
        >
          <div className="space-y-4 p-2 font-sans bg-white border border-slate-200 rounded p-6">
            <div className="flex justify-between items-start border-b border-slate-200 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{previewInvoice.invoiceNumber}</h3>
                <p className="text-xs text-slate-500">Issue Date: {formatDate(previewInvoice.issueDate)}</p>
                <p className="text-xs text-slate-500">Due Date: {formatDate(previewInvoice.dueDate)}</p>
              </div>
              <Badge
                variant={previewInvoice.status === "paid" ? "success" : "warning"}
              >
                {previewInvoice.status?.toUpperCase() || "DRAFT"}
              </Badge>
            </div>

            <div className="py-2">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Billed To</span>
              <p className="text-sm font-semibold text-slate-900">{previewInvoice.customerName}</p>
              <p className="text-xs text-slate-500">{previewInvoice.customerEmail}</p>
            </div>

            <table className="w-full text-xs text-left text-slate-700 border-t border-b border-slate-200 my-4">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 text-[10px] uppercase">
                  <th className="py-2">Item</th>
                  <th className="py-2 text-center">Qty</th>
                  <th className="py-2 text-right">Price</th>
                  <th className="py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {(previewInvoice.items || []).map((itm, i) => (
                  <tr key={i} className="border-b border-slate-">
                    <td className="py-2 font-medium">{itm.description}</td>
                    <td className="py-2 text-center">{itm.quantity}</td>
                    <td className="py-2 text-right">{formatCurrency(itm.unitPrice, previewInvoice.currency)}</td>
                    <td className="py-2 text-right font-semibold">
                      {formatCurrency(itm.quantity * itm.unitPrice, previewInvoice.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="text-right space-y-1">
              <div className="text-xs text-slate-500">
                Subtotal: {formatCurrency(previewInvoice.subtotal || previewInvoice.totalAmount, previewInvoice.currency)}
              </div>
              {previewInvoice.tax > 0 && (
                <div className="text-xs text-slate-500">Tax: {previewInvoice.tax}%</div>
              )}
              <div className="text-base font-bold text-slate-900">
                Grand Total: {formatCurrency(previewInvoice.totalAmount || previewInvoice.subtotal, previewInvoice.currency)}
              </div>
            </div>

            <div className="flex justify-between items-center pt-4 border-t border-slate-200">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => window.print()}
              >
                <Download className="w-3.5 h-3.5 mr-1.5" /> Print / Save PDF
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setPreviewInvoice(null)}
              >
                Close Preview
              </Button>
            </div>
          </div>
        </Modal>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        isLoading={isDeleting}
        title={`Delete ${deleteTarget?.type || "record"}`}
        message={`Delete ${deleteTarget?.name || "this record"}? This cannot be undone.`}
        confirmText="Confirm Delete"
      />

      <Modal
        isOpen={isLedgerEditOpen}
        onClose={() => setIsLedgerEditOpen(false)}
        title="Edit Ledger Entry"
        size="md"
      >
        <form onSubmit={saveLedgerEdit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Type</label>
              <select
                value={ledgerForm.type}
                onChange={(e) => setLedgerForm({ ...ledgerForm, type: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-slate-800"
              >
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>
            </div>
            <Input
              label="Date"
              type="date"
              value={ledgerForm.date}
              onChange={(e) => setLedgerForm({ ...ledgerForm, date: e.target.value })}
              required
            />
          </div>
          <Input
            label="Category"
            value={ledgerForm.category}
            onChange={(e) => setLedgerForm({ ...ledgerForm, category: e.target.value })}
            required
          />
          <Input
            label="Description"
            value={ledgerForm.description}
            onChange={(e) => setLedgerForm({ ...ledgerForm, description: e.target.value })}
          />
          <Input
            label="Amount (PKR)"
            type="number"
            min="0"
            step="0.01"
            value={ledgerForm.amount}
            onChange={(e) => setLedgerForm({ ...ledgerForm, amount: e.target.value })}
            required
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setIsLedgerEditOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" isLoading={isSavingLedger}>Save Entry</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
