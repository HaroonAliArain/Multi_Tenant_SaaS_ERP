import { useCallback, useEffect, useState } from "react";
import {
  FileText,
  RefreshCw,
  Search,
  Filter,
  Shield,
  Clock,
} from "lucide-react";
import apiClient from "../../../api/client";
import { Alert } from "../../../components/common/Alert";
import { Badge } from "../../../components/common/Badge";
import { Button } from "../../../components/common/Button";
import { Skeleton } from "../../../components/common/Skeleton";
import { formatDateTime } from "../../../utils/formatters";

const getPayload = (res) => res?.data ?? res;

export function AdminAuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const loadLogs = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const res = await apiClient.get("/api/admin/audit-logs", {
        params: {
          action: actionFilter || undefined,
          limit: 100,
        },
      });
      const data = getPayload(res);
      const list = Array.isArray(data) ? data : data?.logs || [];
      setLogs(list);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to load platform audit trail.");
    } finally {
      setIsLoading(false);
    }
  }, [actionFilter]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const filteredLogs = logs.filter((log) => {
    const q = searchTerm.toLowerCase();
    const action = (log.action || "").toLowerCase();
    const actor = (log.actorEmail || log.userId || "").toLowerCase();
    const target = (log.targetType || log.targetId || "").toLowerCase();
    return action.includes(q) || actor.includes(q) || target.includes(q);
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-3 border-b border-slate-200">
        <div>
          <h1 className="text-lg font-semibold text-slate-900 tracking-tight">
            Audit Logs
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Platform security events and tenant operations.
          </p>
        </div>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError("")} />}

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white p-3 rounded-lg border border-slate-200">
        <div className="relative w-full sm:w-80">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search action, actor, target..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-slate-800"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="text-xs bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-900 focus:outline-none focus:border-slate-800"
          >
            <option value="">All Security Events</option>
            <option value="TENANT_ACTIVATED">Tenant Activated</option>
            <option value="TENANT_SUSPENDED">Tenant Suspended</option>
            <option value="PLAN_CREATED">Plan Created</option>
            <option value="PLAN_UPDATED">Plan Updated</option>
            <option value="SUPER_ADMIN_LOGIN">Admin Login</option>
          </select>
        </div>
      </div>

      {/* Audit Logs Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-800">Security Events Journal</span>
          <span className="text-xs text-slate-500">{filteredLogs.length} events</span>
        </div>

        {isLoading ? (
          <div className="p-4 space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400 space-y-2">
            <FileText className="w-8 h-8 mx-auto text-slate-" />
            <p>No platform audit records matched your filter criteria.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate- border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-2.5">Timestamp</th>
                  <th className="px-4 py-2.5">Action</th>
                  <th className="px-4 py-2.5">Target</th>
                  <th className="px-4 py-2.5">Actor</th>
                  <th className="px-4 py-2.5">Origin IP</th>
                  <th className="px-4 py-2.5">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLogs.map((log, idx) => (
                  <tr key={log._id || idx} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">
                      {formatDateTime(log.createdAt || log.timestamp)}
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge
                        variant={
                          log.action?.includes("ACTIVATED")
                            ? "success"
                            : log.action?.includes("SUSPENDED") || log.action?.includes("DELETED")
                            ? "danger"
                            : "info"
                        }
                      >
                        {log.action || "EVENT"}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-slate-800">
                      {log.targetType ? `${log.targetType}: ` : ""}
                      {log.targetId || "N/A"}
                    </td>
                    <td className="px-4 py-2.5 text-slate-700 font-medium">
                      {log.actorEmail || log.userId || "System / Admin"}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500">
                      {log.ipAddress || log.ip || "127.0.0.1"}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600 text-[11px] max-w-xs truncate">
                      {typeof log.details === "object"
                        ? JSON.stringify(log.details)
                        : log.details || "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
