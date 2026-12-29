import { useCallback, useEffect, useMemo, useState } from "react";
import { BarChart3, RefreshCw } from "lucide-react";
import { reportApi } from "../api/reportApi";
import { Alert } from "../../../components/common/Alert";
import { Badge } from "../../../components/common/Badge";
import { Button } from "../../../components/common/Button";
import { Skeleton } from "../../../components/common/Skeleton";
import { formatCurrency } from "../../../utils/formatters";

const getPayload = (response) => response?.data ?? response;

const reportTabs = [
  { id: "employees", label: "Employees", loader: reportApi.employees },
  { id: "attendance", label: "Attendance", loader: reportApi.attendance },
  { id: "leave", label: "Leaves", loader: reportApi.leave },
  { id: "payroll", label: "Payroll", loader: reportApi.payroll },
  { id: "projects", label: "Projects", loader: reportApi.projects },
  { id: "finance", label: "Finance", loader: reportApi.finance },
  { id: "inventory", label: "Inventory", loader: reportApi.inventory },
  { id: "recruitment", label: "Recruitment", loader: reportApi.recruitment },
];

const summaryCards = (reportType, data) => {
  const summary = data?.summary || data || {};
  switch (reportType) {
    case "employees":
      return [
        { label: "Total", value: summary.totalEmployees ?? 0 },
        { label: "Active", value: summary.active ?? 0 },
        { label: "Inactive", value: summary.inactive ?? 0 },
        { label: "Salary roll", value: formatCurrency(summary.totalSalary || 0) },
      ];
    case "attendance":
      return [
        { label: "Records", value: summary.totalRecords ?? 0 },
        { label: "Present", value: summary.present ?? 0 },
        { label: "Absent", value: summary.absent ?? 0 },
        { label: "On leave", value: summary.onLeave ?? 0 },
      ];
    case "leave":
      return [
        { label: "Requests", value: summary.totalRequests ?? 0 },
        { label: "Pending", value: summary.pending ?? 0 },
        { label: "Approved", value: summary.approved ?? 0 },
        { label: "Rejected", value: summary.rejected ?? 0 },
      ];
    case "payroll":
      return [
        { label: "Records", value: summary.totalRecords ?? 0 },
        { label: "Draft", value: summary.draft ?? 0 },
        { label: "Processed", value: summary.processed ?? 0 },
        { label: "Paid net", value: formatCurrency(summary.netSalary || 0) },
      ];
    case "projects":
      return [
        { label: "Projects", value: summary.totalProjects ?? 0 },
        { label: "Active", value: summary.active ?? 0 },
        { label: "Completed", value: summary.completed ?? 0 },
        { label: "Budget", value: formatCurrency(summary.totalBudget || 0) },
      ];
    case "finance":
      return [
        { label: "Transactions", value: summary.totalTransactions ?? 0 },
        { label: "Income", value: formatCurrency(summary.totalIncome || 0) },
        { label: "Expense", value: formatCurrency(summary.totalExpenses || 0) },
        { label: "Net", value: formatCurrency(summary.netBalance || 0) },
      ];
    case "inventory":
      return [
        { label: "Products", value: summary.totalProducts ?? 0 },
        { label: "Active", value: summary.activeProducts ?? 0 },
        { label: "Low stock", value: summary.lowStockProducts ?? 0 },
        { label: "Stock value", value: formatCurrency(summary.totalInventoryValue || 0) },
      ];
    case "recruitment":
      return [
        { label: "Openings", value: summary.jobOpenings?.total ?? 0 },
        { label: "Candidates", value: summary.candidates?.total ?? 0 },
        { label: "Applications", value: summary.applications?.total ?? 0 },
        { label: "Interviews", value: summary.interviews?.total ?? 0 },
      ];
    default:
      return Object.entries(summary)
        .filter(([, value]) => typeof value === "number" || typeof value === "string")
        .slice(0, 4)
        .map(([label, value]) => ({ label, value }));
  }
};

const monthStart = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
};
const today = () => new Date().toISOString().slice(0, 10);

export function ReportsPage() {
  const [activeTab, setActiveTab] = useState("employees");
  const [report, setReport] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [startDate, setStartDate] = useState(monthStart);
  const [endDate, setEndDate] = useState(today);
  const [statusFilter, setStatusFilter] = useState("");

  const loadReport = useCallback(async () => {
    const tab = reportTabs.find((item) => item.id === activeTab);
    if (!tab) return;
    setIsLoading(true);
    setError("");
    try {
      const params = {};
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      if (statusFilter) params.status = statusFilter;
      const response = await tab.loader(params);
      setReport(getPayload(response));
    } catch (requestError) {
      setReport(null);
      setError(requestError.message || "Could not load report.");
    } finally {
      setIsLoading(false);
    }
  }, [activeTab, startDate, endDate, statusFilter]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const cards = useMemo(() => summaryCards(activeTab, report), [activeTab, report]);
  const records = useMemo(() => {
    if (Array.isArray(report?.records)) return report.records.slice(0, 12);
    if (report?.records && typeof report.records === "object") {
      const nested = Object.values(report.records).find((value) => Array.isArray(value));
      return Array.isArray(nested) ? nested.slice(0, 12) : [];
    }
    return [];
  }, [report]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-3 border-b border-slate-200">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-slate-900">Reports</h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Cross-module operational summaries from the live tenant database.
          </p>
        </div>
        <Button size="sm" variant="secondary" onClick={loadReport} leftIcon={<RefreshCw className="h-3.5 w-3.5" />}>
          Refresh
        </Button>
      </div>

      {error && <Alert type="error" message={error} />}

      <div className="surface-card p-3 flex flex-col sm:flex-row gap-2 sm:items-end">
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">Start date</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800 focus:outline-none focus:border-slate-900"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">End date</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800 focus:outline-none focus:border-slate-900"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">Status</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800 focus:outline-none focus:border-slate-900"
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="completed">Completed</option>
            <option value="paid">Paid</option>
          </select>
        </div>
        <Button size="sm" onClick={loadReport}>Apply filters</Button>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {reportTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              activeTab === tab.id ? "bg-slate-900 text-white" : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-24 rounded-xl" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {cards.map((card) => (
              <div key={card.label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{card.label}</p>
                  <BarChart3 className="h-3.5 w-3.5 text-slate-300" />
                </div>
                <p className="mt-2 text-xl font-semibold text-slate-900">{card.value}</p>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
              <h2 className="text-sm font-semibold text-slate-900">Sample records</h2>
              <Badge variant="default">{records.length} shown</Badge>
            </div>
            {records.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-slate-400">
                No detail rows available for this report. Summary metrics above still reflect live aggregates.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                    <tr>
                      {Object.keys(records[0])
                        .filter((key) => !["_id", "__v", "tenantId"].includes(key))
                        .slice(0, 5)
                        .map((key) => (
                          <th key={key} className="px-4 py-2.5">{key}</th>
                        ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {records.map((row, index) => (
                      <tr key={row._id || index}>
                        {Object.entries(row)
                          .filter(([key]) => !["_id", "__v", "tenantId"].includes(key))
                          .slice(0, 5)
                          .map(([key, value]) => (
                            <td key={key} className="px-4 py-2.5 max-w-[180px] truncate">
                              {typeof value === "object" && value !== null
                                ? (value.name || value.title || value.email || value._id || JSON.stringify(value))
                                : String(value ?? "—")}
                            </td>
                          ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
