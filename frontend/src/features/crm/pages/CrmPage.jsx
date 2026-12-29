import { useCallback, useEffect, useState } from "react";
import {
  Users,
  Target,
  PhoneCall,
  Plus,
  RefreshCw,
  TrendingUp,
  ArrowRight,
  Calendar,
  Building,
  Mail,
  CheckCircle2,
  Trash2,
  Pencil,
} from "lucide-react";
import { crmApi } from "../api/crmApi";
import { Alert } from "../../../components/common/Alert";
import { Badge } from "../../../components/common/Badge";
import { Button } from "../../../components/common/Button";
import { ConfirmDialog } from "../../../components/common/ConfirmDialog";
import { Input } from "../../../components/common/Input";
import { Modal } from "../../../components/common/Modal";
import { Skeleton } from "../../../components/common/Skeleton";
import { formatCurrency, formatDate, formatDateTime } from "../../../utils/formatters";

const getPayload = (res) => res?.data ?? res;

const DEAL_STAGES = [
  { key: "new", label: "New Lead" },
  { key: "contacted", label: "Contacted" },
  { key: "proposal", label: "Proposal Sent" },
  { key: "negotiation", label: "Negotiating" },
  { key: "won", label: "Closed Won" },
  { key: "lost", label: "Closed Lost" },
];

export function CrmPage() {
  const [activeTab, setActiveTab] = useState("pipeline");
  const [deals, setDeals] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [followUps, setFollowUps] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Modals
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [isDealModalOpen, setIsDealModalOpen] = useState(false);
  const [isFollowUpModalOpen, setIsFollowUpModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [editingCustomerId, setEditingCustomerId] = useState(null);
  const [editingDealId, setEditingDealId] = useState(null);

  // Forms
  const [customerForm, setCustomerForm] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    type: "lead",
    address: "",
  });

  const [dealForm, setDealForm] = useState({
    title: "",
    customerId: "",
    value: "",
    currency: "PKR",
    stage: "new",
    probability: 50,
    expectedCloseDate: new Date(Date.now() + 30 * 86400000).toISOString(),
    notes: "",
  });

  const [followUpForm, setFollowUpForm] = useState({
    customerId: "",
    type: "call",
    subject: "",
    description: "",
    scheduledAt: new Date(Date.now() + 86400000).toISOString(),
  });

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const [dealsRes, custRes, folRes] = await Promise.allSettled([
        crmApi.getDeals({ limit: 100 }),
        crmApi.getCustomers({ limit: 100 }),
        crmApi.getFollowUps({ limit: 100 }),
      ]);

      if (dealsRes.status === "fulfilled") {
        const d = getPayload(dealsRes.value);
        setDeals(Array.isArray(d) ? d : d?.deals || []);
      }
      if (custRes.status === "fulfilled") {
        const c = getPayload(custRes.value);
        setCustomers(Array.isArray(c) ? c : c?.customers || []);
      }
      if (folRes.status === "fulfilled") {
        const f = getPayload(folRes.value);
        setFollowUps(Array.isArray(f) ? f : f?.followUps || []);
      }
    } catch (err) {
      setError(err?.message || "Failed to load CRM data.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Stage change for Deals Kanban
  const handleStageMove = async (dealId, nextStage) => {
    try {
      await crmApi.updateDealStatus(dealId, nextStage);
      setNotice(`Deal advanced to ${nextStage}.`);
      loadData();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to advance stage.");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setError("");
    try {
      if (deleteTarget.type === "customer") {
        await crmApi.deleteCustomer(deleteTarget.id);
        setNotice("Customer deleted.");
      } else if (deleteTarget.type === "deal") {
        await crmApi.deleteDeal(deleteTarget.id);
        setNotice("Deal deleted.");
      } else if (deleteTarget.type === "followup") {
        await crmApi.deleteFollowUp(deleteTarget.id);
        setNotice("Follow-up deleted.");
      }
      setDeleteTarget(null);
      await loadData();
    } catch (requestError) {
      setError(requestError.message || "Could not delete record.");
    } finally {
      setIsDeleting(false);
    }
  };

  const completeFollowUp = async (followUp) => {
    setError("");
    try {
      await crmApi.updateFollowUpStatus(followUp._id || followUp.id, "completed");
      setNotice("Follow-up marked completed.");
      await loadData();
    } catch (requestError) {
      setError(requestError.message || "Could not update follow-up.");
    }
  };

  const openEditCustomer = (customer) => {
    setEditingCustomerId(customer._id || customer.id);
    setCustomerForm({
      name: customer.name || "",
      email: customer.email || "",
      phone: customer.phone || "",
      company: customer.company || "",
      type: customer.type || "lead",
      address: customer.address || "",
    });
    setIsCustomerModalOpen(true);
  };

  const openEditDeal = (deal) => {
    setEditingDealId(deal._id || deal.id);
    setDealForm({
      title: deal.title || "",
      customerId: deal.customerId?._id || deal.customerId || "",
      value: deal.value != null ? String(deal.value) : "",
      currency: deal.currency || "PKR",
      stage: deal.stage || "new",
      probability: deal.probability ?? 50,
      expectedCloseDate: deal.expectedCloseDate || new Date(Date.now() + 30 * 86400000).toISOString(),
      notes: deal.notes || "",
    });
    setIsDealModalOpen(true);
  };

  // Create / Update Customer
  const handleCreateCustomer = async (e) => {
    e.preventDefault();
    setError("");
    try {
      if (editingCustomerId) {
        await crmApi.updateCustomer(editingCustomerId, customerForm);
        setNotice("Customer updated successfully.");
      } else {
        await crmApi.createCustomer(customerForm);
        setNotice("Customer lead created successfully.");
      }
      setIsCustomerModalOpen(false);
      setEditingCustomerId(null);
      setCustomerForm({ name: "", email: "", phone: "", company: "", type: "lead", address: "" });
      loadData();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to save customer.");
    }
  };

  // Create / Update Deal
  const handleCreateDeal = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const payload = {
        ...dealForm,
        value: Number(dealForm.value) || 0,
        probability: Number(dealForm.probability) || 50,
      };
      if (editingDealId) {
        await crmApi.updateDeal(editingDealId, payload);
        setNotice("Deal updated successfully.");
      } else {
        await crmApi.createDeal(payload);
        setNotice("Deal created successfully.");
      }
      setIsDealModalOpen(false);
      setEditingDealId(null);
      setDealForm({
        title: "",
        customerId: "",
        value: "",
        currency: "PKR",
        stage: "new",
        probability: 50,
        expectedCloseDate: new Date(Date.now() + 30 * 86400000).toISOString(),
        notes: "",
      });
      loadData();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to save deal.");
    }
  };

  // Create Follow-up
  const handleCreateFollowUp = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await crmApi.createFollowUp(followUpForm);
      setNotice("Follow-up task scheduled.");
      setIsFollowUpModalOpen(false);
      setFollowUpForm({ customerId: "", type: "call", subject: "", description: "", scheduledAt: new Date(Date.now() + 86400000).toISOString() });
      loadData();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to schedule follow-up.");
    }
  };

  // Calculations
  const totalPipelineValue = deals.reduce((sum, d) => sum + (Number(d.value) || 0), 0);
  const wonDeals = deals.filter((d) => d.stage === "won");
  const wonValue = wonDeals.reduce((sum, d) => sum + (Number(d.value) || 0), 0);
  const activeLeadsCount = customers.filter((c) => c.type === "lead" || c.status === "active").length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-lg font-semibold text-slate-900 tracking-tight">CRM & Sales</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage deals, client accounts, and follow-ups.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {activeTab === "pipeline" && (
            <Button variant="primary" size="sm" onClick={() => setIsDealModalOpen(true)}>
              <Plus className="w-3.5 h-3.5 mr-1" />
              New Deal
            </Button>
          )}
          {activeTab === "customers" && (
            <Button variant="primary" size="sm" onClick={() => setIsCustomerModalOpen(true)}>
              <Plus className="w-3.5 h-3.5 mr-1" />
              Add Contact
            </Button>
          )}
          {activeTab === "followups" && (
            <Button variant="primary" size="sm" onClick={() => setIsFollowUpModalOpen(true)}>
              <Plus className="w-3.5 h-3.5 mr-1" />
              New Follow-up
            </Button>
          )}
        </div>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError("")} />}
      {notice && <Alert type="success" message={notice} onClose={() => setNotice("")} />}

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Pipeline Value", value: formatCurrency(totalPipelineValue), sub: `${deals.length} deals` },
          { label: "Closed Won", value: formatCurrency(wonValue), sub: `${wonDeals.length} won` },
          { label: "Contacts", value: activeLeadsCount, sub: `${customers.length} registered` },
          { label: "Follow-ups", value: followUps.length, sub: "Pending calls & tasks" },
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
            { id: "pipeline", label: "Deals Kanban" },
            { id: "customers", label: `Customers & Leads (${customers.length})` },
            { id: "followups", label: `Follow-ups (${followUps.length})` },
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

      {isLoading && (
        <div className="space-y-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      )}

      {/* Tab 1: Deals Kanban */}
      {!isLoading && activeTab === "pipeline" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
          {DEAL_STAGES.map((col, idx) => {
            const colDeals = deals.filter((d) => (d.stage || "new") === col.key);
            const colTotal = colDeals.reduce((sum, d) => sum + (Number(d.value) || 0), 0);
            return (
              <div key={col.key} className="bg-slate-50 rounded-lg p-2.5 flex flex-col min-h-[420px] border border-slate-200">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200 mb-2">
                  <span className="text-[11px] font-bold text-slate-800 uppercase tracking-wide">
                    {col.label}
                  </span>
                  <span className="text-[10px] font-mono bg-white px-1.5 py-0.5 rounded border border-slate-200 text-slate-600">
                    {colDeals.length}
                  </span>
                </div>
                <div className="text-[11px] font-medium text-slate-500 mb-2">
                  {formatCurrency(colTotal)}
                </div>

                <div className="space-y-2 flex-1 overflow-y-auto">
                  {colDeals.length === 0 ? (
                    <div className="text-[11px] text-slate-400 text-center py-8">
                      No deals in this stage
                    </div>
                  ) : (
                    colDeals.map((deal) => {
                      const nextStage = DEAL_STAGES[idx + 1]?.key;
                      const prevStage = DEAL_STAGES[idx - 1]?.key;
                      return (
                        <div
                          key={deal._id || deal.id}
                          className="bg-white border border-slate-200 rounded p-2.5 shadow-xs space-y-1.5"
                        >
                          <div className="text-xs font-semibold text-slate-900 leading-snug">
                            {deal.title}
                          </div>
                          <div className="text-xs font-bold text-emerald-700">
                            {formatCurrency(deal.value, deal.currency || "PKR")}
                          </div>
                          {deal.customerId && (
                            <div className="text-[11px] text-slate-500 flex items-center gap-1">
                              <Building className="w-3 h-3 text-slate-400" />
                              <span className="truncate">
                                {deal.customerId?.name || deal.customerId?.company || "Account"}
                              </span>
                            </div>
                          )}
                          <div className="pt-1.5 flex items-center justify-between border-t border-slate-100 text-[10px] text-slate-400 gap-1">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                title="Edit deal"
                                onClick={() => openEditDeal(deal)}
                                className="inline-flex items-center text-slate-600 hover:text-slate-900 font-medium"
                              >
                                <Pencil className="w-2.5 h-2.5 mr-0.5" /> Edit
                              </button>
                              <button
                                type="button"
                                title="Delete deal"
                                onClick={() => setDeleteTarget({ type: "deal", id: deal._id || deal.id, name: deal.title })}
                                className="inline-flex items-center text-rose-600 hover:text-rose-800 font-medium"
                              >
                                <Trash2 className="w-2.5 h-2.5 mr-0.5" /> Delete
                              </button>
                            </div>
                            <div className="flex items-center gap-2">
                              {prevStage && (
                                <button
                                  type="button"
                                  onClick={() => handleStageMove(deal._id || deal.id, prevStage)}
                                  title={`Move back to ${prevStage}`}
                                  className="inline-flex items-center text-slate-600 hover:text-slate-900 font-medium"
                                >
                                  Back
                                </button>
                              )}
                              {nextStage && (
                                <button
                                  type="button"
                                  onClick={() => handleStageMove(deal._id || deal.id, nextStage)}
                                  title={`Move to ${nextStage}`}
                                  className="inline-flex items-center text-blue-600 hover:text-blue-800 font-medium"
                                >
                                  Advance <ArrowRight className="w-2.5 h-2.5 ml-0.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Tab 2: Customers & Leads */}
      {!isLoading && activeTab === "customers" && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800">Directory & Lead Accounts</span>
            <Button
              size="xs"
              variant="primary"
              onClick={() => {
                setEditingCustomerId(null);
                setCustomerForm({ name: "", email: "", phone: "", company: "", type: "lead", address: "" });
                setIsCustomerModalOpen(true);
              }}
            >
              <Plus className="w-3 h-3 mr-1" /> Add Account
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-2.5">Name</th>
                  <th className="px-4 py-2.5">Company</th>
                  <th className="px-4 py-2.5">Contact Info</th>
                  <th className="px-4 py-2.5">Type</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Added Date</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                      No accounts or leads registered yet. Click &apos;Add Account&apos; to begin.
                    </td>
                  </tr>
                ) : (
                  customers.map((c) => (
                    <tr key={c._id || c.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-medium text-slate-900">{c.name}</td>
                      <td className="px-4 py-2.5 text-slate-600">{c.company || "-"}</td>
                      <td className="px-4 py-2.5 space-y-0.5">
                        <div className="flex items-center gap-1 text-slate-700">
                          <Mail className="w-3 h-3 text-slate-400" /> {c.email}
                        </div>
                        {c.phone && (
                          <div className="flex items-center gap-1 text-[11px] text-slate-500">
                            <PhoneCall className="w-3 h-3 text-slate-400" /> {c.phone}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge variant={c.type === "customer" ? "success" : c.type === "lead" ? "warning" : "info"}>
                          {c.type || "lead"}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge variant={c.status === "active" ? "success" : "default"}>
                          {c.status || "active"}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 text-slate-500">{formatDate(c.createdAt)}</td>
                      <td className="px-4 py-2.5 text-right space-x-1 whitespace-nowrap">
                        <Button
                          size="xs"
                          variant="secondary"
                          title="Edit customer"
                          onClick={() => openEditCustomer(c)}
                          leftIcon={<Pencil className="w-3 h-3" />}
                        >
                          Edit
                        </Button>
                        <Button
                          size="xs"
                          variant="outline"
                          title="Delete customer"
                          onClick={() => setDeleteTarget({ type: "customer", id: c._id || c.id, name: c.name })}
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

      {/* Tab 3: Follow-ups */}
      {!isLoading && activeTab === "followups" && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800">Touchpoint Activity & Scheduled Follow-ups</span>
            <Button size="xs" variant="primary" onClick={() => setIsFollowUpModalOpen(true)}>
              <Plus className="w-3 h-3 mr-1" /> Schedule Follow-up
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-2.5">Scheduled At</th>
                  <th className="px-4 py-2.5">Type</th>
                  <th className="px-4 py-2.5">Subject</th>
                  <th className="px-4 py-2.5">Customer / Account</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {followUps.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                      No scheduled follow-ups. Stay on top of client deals by scheduling meetings and calls.
                    </td>
                  </tr>
                ) : (
                  followUps.map((fol) => (
                    <tr key={fol._id || fol.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 text-slate-700 font-medium">
                        {formatDateTime(fol.scheduledAt)}
                      </td>
                      <td className="px-4 py-2.5 capitalize font-semibold text-slate-800">
                        {fol.type}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="font-medium text-slate-900">{fol.subject}</div>
                        {fol.description && <div className="text-[11px] text-slate-500">{fol.description}</div>}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">
                        {fol.customerId?.name || fol.customerId?.company || fol.customerId || "Client"}
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge variant={fol.status === "completed" ? "success" : "warning"}>
                          {fol.status || "pending"}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="inline-flex gap-1">
                          {fol.status !== "completed" && (
                            <Button size="xs" variant="secondary" onClick={() => completeFollowUp(fol)}>
                              Complete
                            </Button>
                          )}
                          <Button
                            size="xs"
                            variant="outline"
                            onClick={() => setDeleteTarget({ type: "followup", id: fol._id || fol.id, name: fol.subject })}
                            leftIcon={<Trash2 className="w-3 h-3" />}
                          >
                            Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Customer Modal */}
      <Modal
        isOpen={isCustomerModalOpen}
        onClose={() => {
          setIsCustomerModalOpen(false);
          setEditingCustomerId(null);
        }}
        title={editingCustomerId ? "Edit Customer / Lead" : "Add Customer / Lead"}
        size="md"
      >
        <form onSubmit={handleCreateCustomer} className="space-y-3">
          <Input
            label="Full Name"
            placeholder="John Doe"
            value={customerForm.name}
            onChange={(e) => setCustomerForm({ ...customerForm, name: e.target.value })}
            required
          />
          <Input
            label="Email Address"
            type="email"
            placeholder="john@example.com"
            value={customerForm.email}
            onChange={(e) => setCustomerForm({ ...customerForm, email: e.target.value })}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Phone Number"
              placeholder="+1 (555) 000-0000"
              value={customerForm.phone}
              onChange={(e) => setCustomerForm({ ...customerForm, phone: e.target.value })}
            />
            <Input
              label="Company Name"
              placeholder="Enterprise Corp"
              value={customerForm.company}
              onChange={(e) => setCustomerForm({ ...customerForm, company: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Classification Type</label>
            <select
              value={customerForm.type}
              onChange={(e) => setCustomerForm({ ...customerForm, type: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-slate-800"
            >
              <option value="lead">Lead</option>
              <option value="prospect">Prospect</option>
              <option value="customer">Customer</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setIsCustomerModalOpen(false);
                setEditingCustomerId(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editingCustomerId ? "Update Account" : "Save Account"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Deal Modal */}
      <Modal
        isOpen={isDealModalOpen}
        onClose={() => {
          setIsDealModalOpen(false);
          setEditingDealId(null);
        }}
        title={editingDealId ? "Edit Sales Deal" : "Create New Sales Deal"}
        size="md"
      >
        <form onSubmit={handleCreateDeal} className="space-y-3">
          <Input
            label="Deal Title"
            placeholder="e.g. Enterprise Cloud ERP Migration"
            value={dealForm.title}
            onChange={(e) => setDealForm({ ...dealForm, title: e.target.value })}
            required
          />
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Associated Customer / Account</label>
            <select
              value={dealForm.customerId}
              onChange={(e) => setDealForm({ ...dealForm, customerId: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-slate-800"
              required
            >
              <option value="">Select an account...</option>
              {customers.map((c) => (
                <option key={c._id || c.id} value={c._id || c.id}>
                  {c.name} {c.company ? `(${c.company})` : ""}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Deal Value (PKR)"
              type="number"
              step="0.01"
              min="0"
              placeholder="25000"
              value={dealForm.value}
              onChange={(e) => setDealForm({ ...dealForm, value: e.target.value })}
              required
            />
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Initial Stage</label>
              <select
                value={dealForm.stage}
                onChange={(e) => setDealForm({ ...dealForm, stage: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-slate-800"
              >
                {DEAL_STAGES.map((s) => (
                  <option key={s.key} value={s.key}>{s.label}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setIsDealModalOpen(false);
                setEditingDealId(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editingDealId ? "Update Deal" : "Create Deal"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Follow-up Modal */}
      <Modal
        isOpen={isFollowUpModalOpen}
        onClose={() => setIsFollowUpModalOpen(false)}
        title="Schedule Client Follow-up"
        size="md"
      >
        <form onSubmit={handleCreateFollowUp} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Customer / Lead</label>
            <select
              value={followUpForm.customerId}
              onChange={(e) => setFollowUpForm({ ...followUpForm, customerId: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-slate-800"
              required
            >
              <option value="">Select customer...</option>
              {customers.map((c) => (
                <option key={c._id || c.id} value={c._id || c.id}>
                  {c.name} {c.company ? `(${c.company})` : ""}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Type</label>
              <select
                value={followUpForm.type}
                onChange={(e) => setFollowUpForm({ ...followUpForm, type: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-slate-800"
              >
                <option value="call">Phone Call</option>
                <option value="meeting">Video / In-person Meeting</option>
                <option value="email">Email</option>
                <option value="whatsapp">WhatsApp / Chat</option>
                <option value="other">Other</option>
              </select>
            </div>
            <Input
              label="Subject"
              placeholder="e.g. Q3 Demo review"
              value={followUpForm.subject}
              onChange={(e) => setFollowUpForm({ ...followUpForm, subject: e.target.value })}
              required
            />
          </div>
          <Input
            label="Scheduled Date & Time"
            type="datetime-local"
            value={followUpForm.scheduledAt.slice(0, 16)}
            onChange={(e) => setFollowUpForm({ ...followUpForm, scheduledAt: new Date(e.target.value).toISOString() })}
            required
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setIsFollowUpModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Schedule Touchpoint
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        isLoading={isDeleting}
        title={`Delete ${deleteTarget?.type || "record"}`}
        message={`Delete ${deleteTarget?.name || "this record"}? This cannot be undone.`}
        confirmText="Confirm Delete"
      />
    </div>
  );
}
