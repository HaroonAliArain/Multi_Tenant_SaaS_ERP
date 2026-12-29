import { useCallback, useEffect, useState } from "react";
import {
  CreditCard,
  Plus,
  RefreshCw,
  Edit2,
  Check,
  ShieldCheck,
  Power,
} from "lucide-react";
import apiClient from "../../../api/client";
import { Alert } from "../../../components/common/Alert";
import { Badge } from "../../../components/common/Badge";
import { Button } from "../../../components/common/Button";
import { Input } from "../../../components/common/Input";
import { Modal } from "../../../components/common/Modal";
import { Skeleton } from "../../../components/common/Skeleton";
import { formatCurrency } from "../../../utils/formatters";

const getPayload = (res) => res?.data ?? res;

export function AdminPlansPage() {
  const [plans, setPlans] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  // Form State
  const [form, setForm] = useState({
    name: "",
    slug: "",
    description: "",
    price: 8091,
    billingCycle: "monthly",
    features: "Multi-tenant isolation, Automated Payroll, Cloudinary Docs",
    maxEmployees: 25,
    maxProjects: 10,
    maxStorage: 10,
    isActive: true,
  });

  const loadPlans = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const res = await apiClient.get("/api/admin/plans");
      const data = getPayload(res);
      const list = Array.isArray(data) ? data : data?.plans || [];
      setPlans(list);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to load platform subscription plans.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  const handleOpenCreate = () => {
    setEditingPlan(null);
    setForm({
      name: "",
      slug: "",
      description: "",
      price: 8091,
      billingCycle: "monthly",
      features: "Multi-tenant isolation, Automated Payroll, Cloudinary Docs",
      maxEmployees: 25,
      maxProjects: 10,
      maxStorage: 10,
      isActive: true,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (plan) => {
    setEditingPlan(plan);
    setForm({
      name: plan.name || "",
      slug: plan.slug || "",
      description: plan.description || "",
      price: plan.price ?? 8091,
      billingCycle: plan.billingCycle || "monthly",
      features: Array.isArray(plan.features) ? plan.features.join(", ") : "",
      maxEmployees: plan.limits?.maxEmployees ?? 25,
      maxProjects: plan.limits?.maxProjects ?? 10,
      maxStorage: plan.limits?.maxStorage ?? 10,
      isActive: plan.isActive !== false,
    });
    setIsModalOpen(true);
  };

  const handleSavePlan = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setError("");
    try {
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        description: form.description.trim(),
        price: Number(form.price),
        billingCycle: form.billingCycle,
        features: form.features.split(",").map((f) => f.trim()).filter(Boolean),
        limits: {
          maxEmployees: Number(form.maxEmployees),
          maxProjects: Number(form.maxProjects),
          maxStorage: Number(form.maxStorage),
        },
        isActive: form.isActive,
      };

      if (editingPlan) {
        await apiClient.patch(`/api/admin/plans/${editingPlan._id || editingPlan.id}`, payload);
        setNotice(`Plan '${payload.name}' updated successfully.`);
      } else {
        await apiClient.post("/api/admin/plans", payload);
        setNotice(`New plan '${payload.name}' published.`);
      }
      setIsModalOpen(false);
      loadPlans();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to save plan.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActive = async (plan) => {
    try {
      const planId = plan._id || plan.id;
      const nextStatus = !plan.isActive;
      await apiClient.patch(`/api/admin/plans/${planId}`, { isActive: nextStatus });
      setNotice(`Plan '${plan.name}' ${nextStatus ? "activated" : "deactivated"}.`);
      loadPlans();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to change plan status.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-3 border-b border-slate-200">
        <div>
          <h1 className="text-lg font-semibold text-slate-900 tracking-tight">Subscription Plans</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Pricing tiers, quotas, and billing schedules.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="primary" size="sm" onClick={handleOpenCreate}>
            <Plus className="w-3.5 h-3.5 mr-1" />
            New Plan
          </Button>
        </div>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError("")} />}
      {notice && <Alert type="success" message={notice} onClose={() => setNotice("")} />}

      {/* Plans Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-800">Defined Platform Tiers</span>
          <span className="text-xs text-slate-500">{plans.length} tiers active</span>
        </div>

        {isLoading ? (
          <div className="p-4 space-y-3">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : plans.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400 space-y-2">
            <CreditCard className="w-8 h-8 mx-auto text-slate-" />
            <p>No platform tiers configured yet. Click &apos;New Subscription Plan&apos; to create one.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate- border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-2.5">Plan Name</th>
                  <th className="px-4 py-2.5">Slug</th>
                  <th className="px-4 py-2.5 text-right">Price</th>
                  <th className="px-4 py-2.5">Cycle</th>
                  <th className="px-4 py-2.5">Quota Limits</th>
                  <th className="px-4 py-2.5 text-center">Status</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {plans.map((p) => (
                  <tr key={p._id || p.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5">
                      <div className="font-semibold text-slate-900">{p.name}</div>
                      <div className="text-[11px] text-slate-400">{p.description}</div>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-slate-600">{p.slug}</td>
                    <td className="px-4 py-2.5 text-right font-bold text-slate-900">
                      {formatCurrency(p.price)}
                    </td>
                    <td className="px-4 py-2.5 capitalize text-slate-600">{p.billingCycle}</td>
                    <td className="px-4 py-2.5 text-[11px] text-slate-600 space-y-0.5">
                      <div>Seats: <strong>{p.limits?.maxEmployees ?? "Uncapped"}</strong></div>
                      <div>Storage: <strong>{p.limits?.maxStorage ? `${p.limits.maxStorage} GB` : "5 GB"}</strong></div>
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      <Badge variant={p.isActive !== false ? "success" : "default"}>
                        {p.isActive !== false ? "Active" : "Archived"}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5 text-right space-x-1.5">
                      <Button
                        variant="secondary"
                        size="xs"
                        onClick={() => handleOpenEdit(p)}
                      >
                        <Edit2 className="w-3 h-3 mr-1" /> Edit
                      </Button>
                      <Button
                        variant={p.isActive !== false ? "secondary" : "primary"}
                        size="xs"
                        onClick={() => handleToggleActive(p)}
                      >
                        <Power className="w-3 h-3 mr-1" />
                        {p.isActive !== false ? "Deactivate" : "Activate"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Plan Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingPlan ? `Edit Tier: ${editingPlan.name}` : "Create Platform Plan"}
        size="md"
      >
        <form onSubmit={handleSavePlan} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Plan Name"
              placeholder="Enterprise Scale"
              value={form.name}
              onChange={(e) => {
                const name = e.target.value;
                setForm({
                  ...form,
                  name,
                  slug: editingPlan ? form.slug : name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
                });
              }}
              required
            />
            <Input
              label="Identifier Slug"
              placeholder="enterprise-scale"
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              required
            />
          </div>

          <Input
            label="Plan Description"
            placeholder="For growing organizations requiring dedicated partitions."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Price (PKR)"
              type="number"
              min="0"
              step="0.01"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              required
            />
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Billing Cadence</label>
              <select
                value={form.billingCycle}
                onChange={(e) => setForm({ ...form, billingCycle: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-slate-800"
              >
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Max Employee Seats"
              type="number"
              min="1"
              value={form.maxEmployees}
              onChange={(e) => setForm({ ...form, maxEmployees: e.target.value })}
            />
            <Input
              label="Max Active Projects"
              type="number"
              min="1"
              value={form.maxProjects}
              onChange={(e) => setForm({ ...form, maxProjects: e.target.value })}
            />
            <Input
              label="Max Storage (GB)"
              type="number"
              min="1"
              value={form.maxStorage}
              onChange={(e) => setForm({ ...form, maxStorage: e.target.value })}
            />
          </div>

          <Input
            label="Features (Comma-separated)"
            placeholder="Multi-tenant DB, Custom Roles, API Keys"
            value={form.features}
            onChange={(e) => setForm({ ...form, features: e.target.value })}
          />

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="isActivePlan"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              className="rounded border-slate-300 text-slate-900"
            />
            <label htmlFor="isActivePlan" className="text-xs text-slate-700 cursor-pointer">
              Tier available for tenant selection and upgrades
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={isSaving}>
              {isSaving ? "Saving..." : editingPlan ? "Save Updates" : "Create Tier"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
