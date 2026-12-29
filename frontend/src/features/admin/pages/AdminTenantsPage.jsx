import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Ban,
  CheckCircle2,
  Trash2,
  RefreshCw,
  Eye,
} from "lucide-react";
import { adminApi } from "../api/adminApi";
import { Alert } from "../../../components/common/Alert";
import { Badge } from "../../../components/common/Badge";
import { Button } from "../../../components/common/Button";
import { ConfirmDialog } from "../../../components/common/ConfirmDialog";
import { Modal } from "../../../components/common/Modal";
import { Spinner } from "../../../components/common/Spinner";
import { formatCurrency, formatDate } from "../../../utils/formatters";

const PLAN_OPTIONS = ["free", "starter", "professional", "enterprise"];

const statusVariant = (status) => ({
  active: "success",
  pending: "warning",
  suspended: "warning",
  deleted: "danger",
}[status] || "default");

const tenantKey = (tenant) => tenant.tenantId || tenant._id || tenant.slug;

export function AdminTenantsPage() {
  const [tenants, setTenants] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [confirmAction, setConfirmAction] = useState(null);
  const [detailTenant, setDetailTenant] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadTenants = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const tenantPayload = await adminApi.getTenants();
      const tenantList = Array.isArray(tenantPayload?.tenants)
        ? tenantPayload.tenants
        : Array.isArray(tenantPayload)
          ? tenantPayload
          : [];
      setTenants(tenantList);
    } catch (requestError) {
      setError(requestError.message || "Could not load tenants.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTenants();
  }, [loadTenants]);

  const visibleTenants = useMemo(() => {
    if (statusFilter === "all") return tenants;
    return tenants.filter((tenant) => tenant.status === statusFilter);
  }, [statusFilter, tenants]);

  const runStatusUpdate = async (tenant, status) => {
    const id = tenant.tenantId || tenant._id;
    if (!id) {
      setError("Tenant identifier is missing.");
      return;
    }
    setIsSaving(true);
    setError("");
    setNotice("");
    try {
      await adminApi.updateTenantStatus(id, status);
      setNotice(
        status === "deleted"
          ? `${tenant.companyName || "Tenant"} was soft-deleted.`
          : `${tenant.companyName || "Tenant"} status updated to ${status}.`
      );
      setConfirmAction(null);
      await loadTenants();
    } catch (requestError) {
      setError(requestError.message || "Could not update tenant status.");
    } finally {
      setIsSaving(false);
    }
  };

  const openTenantDetail = async (tenant) => {
    const id = tenant.tenantId || tenant._id;
    if (!id) return;
    setDetailLoading(true);
    setError("");
    try {
      const payload = await adminApi.getTenant(id);
      setDetailTenant(payload?.tenant || payload);
    } catch (requestError) {
      setError(requestError.message || "Could not load tenant details.");
    } finally {
      setDetailLoading(false);
    }
  };

  const runPlanUpdate = async (tenant, plan) => {
    const id = tenant.tenantId || tenant._id;
    if (!id || !plan || plan === tenant.plan) return;
    setIsSaving(true);
    setError("");
    setNotice("");
    try {
      await adminApi.updateTenantPlan(id, plan);
      setNotice(`${tenant.companyName || "Tenant"} plan updated to ${plan}. Billing and modules will match this plan.`);
      await loadTenants();
      if (detailTenant && (detailTenant.tenantId || detailTenant._id) === id) {
        await openTenantDetail({ ...tenant, tenantId: id });
      }
    } catch (requestError) {
      setError(requestError.message || "Could not update tenant plan.");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="py-24 text-center">
        <Spinner size="lg" className="text-teal-800" />
        <p className="mt-3 text-xs text-slate-500">Loading tenants...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="pb-3 border-b border-slate-200 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">
            Tenants & Companies
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Activate, suspend, soft-delete, and change plan tiers.
          </p>
        </div>
        <Button size="sm" variant="secondary" onClick={loadTenants} leftIcon={<RefreshCw className="h-3.5 w-3.5" />}>
          Refresh
        </Button>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError("")} />}
      {notice && <Alert type="success" message={notice} onClose={() => setNotice("")} />}

      <div className="surface-card overflow-hidden">
        <div className="p-3.5 border-b border-slate-200 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="font-semibold text-slate-900 text-xs uppercase tracking-wide">
            All tenants ({visibleTenants.length})
          </h3>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 focus:outline-none focus:border-slate-900"
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="pending">Pending</option>
            <option value="suspended">Suspended</option>
            <option value="deleted">Deleted</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase tracking-wider font-semibold border-b border-slate-200">
              <tr>
                <th className="px-5 py-3.5">Company Name</th>
                <th className="px-5 py-3.5">Workspace Slug</th>
                <th className="px-5 py-3.5">Plan Tier</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Created Date</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {visibleTenants.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-5 py-8 text-center text-slate-500">
                    No tenants registered yet.
                  </td>
                </tr>
              ) : (
                visibleTenants.map((t) => {
                  const isDeleted = t.status === "deleted";
                  const isSuspended = t.status === "suspended";
                  return (
                    <tr key={tenantKey(t)} className="table-row-hover">
                      <td className="px-5 py-3.5 font-medium text-slate-900">
                        {t.companyName || t.name || "Name not provided"}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-slate-600">
                        {t.slug || (t.tenantId ? `tenant_${String(t.tenantId).slice(-8)}` : "—")}
                      </td>
                      <td className="px-5 py-3.5">
                        <select
                          value={t.plan || "free"}
                          disabled={isSaving || isDeleted}
                          onChange={(event) => runPlanUpdate(t, event.target.value)}
                          className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs capitalize text-teal-900 font-semibold focus:outline-none focus:border-slate-900 disabled:opacity-60"
                        >
                          {PLAN_OPTIONS.map((plan) => (
                            <option key={plan} value={plan}>{plan}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge variant={statusVariant(t.status)} size="sm">
                          {t.status || "active"}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {t.createdAt ? formatDate(t.createdAt) : "Not available"}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex justify-end gap-1">
                          <Button
                            size="xs"
                            variant="outline"
                            disabled={detailLoading}
                            onClick={() => openTenantDetail(t)}
                            leftIcon={<Eye className="h-3.5 w-3.5" />}
                          >
                            Details
                          </Button>
                          {!isDeleted && isSuspended && (
                            <Button
                              size="xs"
                              variant="secondary"
                              disabled={isSaving}
                              onClick={() => runStatusUpdate(t, "active")}
                              leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                            >
                              Activate
                            </Button>
                          )}
                          {!isDeleted && !isSuspended && (
                            <Button
                              size="xs"
                              variant="secondary"
                              disabled={isSaving}
                              onClick={() => setConfirmAction({ type: "suspend", tenant: t })}
                              leftIcon={<Ban className="h-3.5 w-3.5" />}
                            >
                              Suspend
                            </Button>
                          )}
                          {!isDeleted && (
                            <Button
                              size="xs"
                              variant="outline"
                              disabled={isSaving}
                              onClick={() => setConfirmAction({ type: "delete", tenant: t })}
                              leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                            >
                              Delete
                            </Button>
                          )}
                          {isDeleted && (
                            <Button
                              size="xs"
                              variant="secondary"
                              disabled={isSaving}
                              onClick={() => runStatusUpdate(t, "active")}
                              leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                            >
                              Restore
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        isOpen={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        isLoading={isSaving}
        confirmVariant={confirmAction?.type === "delete" ? "danger" : "primary"}
        confirmText={confirmAction?.type === "delete" ? "Delete tenant" : "Suspend tenant"}
        title={confirmAction?.type === "delete" ? "Delete tenant" : "Suspend tenant"}
        message={
          confirmAction?.type === "delete"
            ? `Soft-delete ${confirmAction?.tenant?.companyName || "this tenant"}? The organization will be marked deleted and blocked from access. You can restore it later.`
            : `Suspend ${confirmAction?.tenant?.companyName || "this tenant"}? Users will not be able to sign in until the tenant is activated again.`
        }
        onConfirm={() => {
          if (!confirmAction?.tenant) return;
          runStatusUpdate(
            confirmAction.tenant,
            confirmAction.type === "delete" ? "deleted" : "suspended"
          );
        }}
      />

      <Modal
        isOpen={Boolean(detailTenant)}
        onClose={() => setDetailTenant(null)}
        title={detailTenant?.companyName || "Tenant details"}
        description={detailTenant?.slug || detailTenant?.tenantId || ""}
        size="lg"
      >
        {detailTenant && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Status</p>
                <Badge className="mt-1" variant={statusVariant(detailTenant.status)} size="sm">
                  {detailTenant.status || "active"}
                </Badge>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Plan</p>
                <p className="mt-1 font-semibold capitalize text-slate-900">
                  {detailTenant.planDetails?.name || detailTenant.plan || "free"}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Users</p>
                <p className="mt-1 font-semibold text-slate-900">{detailTenant.usage?.users ?? "—"}</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Employees</p>
                <p className="mt-1 font-semibold text-slate-900">{detailTenant.usage?.employees ?? "—"}</p>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 p-3 space-y-2">
              <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Plan limits</p>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <p className="text-slate-500">Employees</p>
                  <p className="font-semibold text-slate-900">{detailTenant.planDetails?.limits?.maxEmployees ?? "—"}</p>
                </div>
                <div>
                  <p className="text-slate-500">Storage</p>
                  <p className="font-semibold text-slate-900">
                    {detailTenant.planDetails?.limits?.maxStorage != null
                      ? `${detailTenant.planDetails.limits.maxStorage} GB`
                      : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Price</p>
                  <p className="font-semibold text-slate-900">
                    {detailTenant.planDetails?.price != null
                      ? formatCurrency(detailTenant.planDetails.price)
                      : "—"}
                  </p>
                </div>
              </div>
              {Array.isArray(detailTenant.planDetails?.features) && detailTenant.planDetails.features.length > 0 && (
                <ul className="mt-2 space-y-1 text-slate-700">
                  {detailTenant.planDetails.features.map((feat) => (
                    <li key={feat}>• {feat}</li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-lg border border-slate-200 p-3 space-y-1">
              <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Billing subscription</p>
              <p className="text-slate-700">
                Status: <strong>{detailTenant.subscription?.status || "none"}</strong>
              </p>
              <p className="text-slate-700">
                Cycle: <strong>{detailTenant.subscription?.billingCycle || "—"}</strong>
              </p>
              <p className="text-slate-700">
                Started: <strong>{detailTenant.subscription?.startDate ? formatDate(detailTenant.subscription.startDate) : "—"}</strong>
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 p-3 space-y-1">
              <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Workspace</p>
              <p className="text-slate-700">Tenant ID: <span className="font-mono">{detailTenant.tenantId}</span></p>
              <p className="text-slate-700">Database: <span className="font-mono">{detailTenant.databaseName || "—"}</span></p>
              <p className="text-slate-700">Created: {detailTenant.createdAt ? formatDate(detailTenant.createdAt) : "—"}</p>
              <p className="text-slate-700">Updated: {detailTenant.updatedAt ? formatDate(detailTenant.updatedAt) : "—"}</p>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <label className="text-slate-600 font-medium">Change plan</label>
              <select
                value={detailTenant.plan || "free"}
                disabled={isSaving || detailTenant.status === "deleted"}
                onChange={(event) => runPlanUpdate(detailTenant, event.target.value)}
                className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs capitalize text-teal-900 font-semibold focus:outline-none focus:border-slate-900 disabled:opacity-60"
              >
                {PLAN_OPTIONS.map((plan) => (
                  <option key={plan} value={plan}>{plan}</option>
                ))}
              </select>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
