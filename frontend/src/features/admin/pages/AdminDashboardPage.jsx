import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FileText,
  RefreshCw,
  Building,
  CreditCard,
} from "lucide-react";
import { adminApi } from "../api/adminApi";
import { Alert } from "../../../components/common/Alert";
import { Button } from "../../../components/common/Button";
import { Spinner } from "../../../components/common/Spinner";
import { formatCurrency, formatDate } from "../../../utils/formatters";

export function AdminDashboardPage() {
  const [stats, setStats] = useState({
    totalTenants: null,
    activeTenants: null,
    mrr: null,
    plansCount: null,
  });
  const [auditLogs, setAuditLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAdminData = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const [dashRes, analyticsRes, tenantsRes, auditRes] = await Promise.allSettled([
        adminApi.getDashboard(),
        adminApi.getAnalytics(),
        adminApi.getTenants(),
        adminApi.getAuditLogs(),
      ]);

      const dash = dashRes.status === "fulfilled" ? dashRes.value : null;
      const analytics = analyticsRes.status === "fulfilled" ? analyticsRes.value : null;
      const tenantPayload = tenantsRes.status === "fulfilled" ? tenantsRes.value : null;
      const auditPayload = auditRes.status === "fulfilled" ? auditRes.value : null;

      const tenantList = Array.isArray(tenantPayload?.tenants)
        ? tenantPayload.tenants
        : Array.isArray(tenantPayload)
          ? tenantPayload
          : [];

      const paidAmount = analytics?.payments?.paid?.amountPaid;
      setStats({
        totalTenants: dash?.tenants?.total ?? tenantList.length,
        activeTenants: dash?.tenants?.active
          ?? tenantList.filter((tenant) => tenant.status === "active").length,
        mrr: typeof paidAmount === "number" ? paidAmount : null,
        plansCount: Array.isArray(analytics?.plans) ? analytics.plans.length : null,
      });

      const logs = Array.isArray(auditPayload?.logs)
        ? auditPayload.logs
        : Array.isArray(auditPayload)
          ? auditPayload
          : [];
      setAuditLogs(logs);
    } catch (requestError) {
      setError(requestError.message || "Could not load platform admin data.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  if (isLoading) {
    return (
      <div className="py-24 text-center">
        <Spinner size="lg" className="text-teal-800" />
        <p className="mt-3 text-xs text-slate-500">Loading platform metrics...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="pb-3 border-b border-slate-200 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">
            Platform Overview
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            High-level tenants, revenue, and recent platform activity.
          </p>
        </div>
        <Button size="sm" variant="secondary" onClick={loadAdminData} leftIcon={<RefreshCw className="h-3.5 w-3.5" />}>
          Refresh
        </Button>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError("")} />}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { title: "Tenants", value: stats.totalTenants ?? "–" },
          { title: "Active Orgs", value: stats.activeTenants ?? "–" },
          { title: "Platform MRR", value: stats.mrr == null ? "–" : formatCurrency(stats.mrr) },
          { title: "Active Plans", value: stats.plansCount ?? "–" },
        ].map((stat, idx) => (
          <div key={idx} className="surface-card p-3">
            <span className="text-[11px] font-medium text-slate-400 block">{stat.title}</span>
            <span className="text-lg font-semibold text-slate-900 font-mono block mt-1">{stat.value}</span>
          </div>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Link
          to="/admin/tenants"
          className="surface-card p-4 flex items-center gap-3 hover:border-slate-300 transition-colors"
        >
          <div className="w-9 h-9 rounded-lg bg-teal-50 text-teal-800 flex items-center justify-center">
            <Building className="w-4 h-4" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">Manage tenants</p>
            <p className="text-[11px] text-slate-500">Activate, suspend, delete, and change plans</p>
          </div>
        </Link>
        <Link
          to="/admin/plans"
          className="surface-card p-4 flex items-center gap-3 hover:border-slate-300 transition-colors"
        >
          <div className="w-9 h-9 rounded-lg bg-teal-50 text-teal-800 flex items-center justify-center">
            <CreditCard className="w-4 h-4" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">Subscription plans</p>
            <p className="text-[11px] text-slate-500">Edit PKR pricing tiers and quotas</p>
          </div>
        </Link>
      </div>

      <div className="surface-card overflow-hidden">
        <div className="p-3.5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-semibold text-slate-900 text-xs uppercase tracking-wide">Recent Activity</h3>
          <Link to="/admin/audit-logs" className="text-[11px] font-semibold text-teal-800 hover:underline">
            View all
          </Link>
        </div>

        <div className="divide-y divide-slate-100 text-xs">
          {auditLogs.length === 0 ? (
            <div className="p-6 text-center text-slate-500">
              No audit records logged yet.
            </div>
          ) : (
            auditLogs.slice(0, 8).map((log, idx) => (
              <div key={log._id || idx} className="p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <FileText className="w-4 h-4 text-teal-800" />
                  <div>
                    <span className="font-semibold text-slate-900">{log.action || "Administrative action"}</span>
                    <span className="text-slate-600 ml-2">by {log.adminEmail || log.actorEmail || "Super Admin"}</span>
                  </div>
                </div>
                <span className="text-slate-600">{log.createdAt ? formatDate(log.createdAt) : "Not available"}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
