import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarClock, Eye, FileDown, Pencil, Play, Trash2, Wallet } from "lucide-react";
import { employeeApi } from "../../employees/api/employeeApi";
import { payrollApi } from "../api/payrollApi";
import { Alert } from "../../../components/common/Alert";
import { Badge } from "../../../components/common/Badge";
import { Button } from "../../../components/common/Button";
import { ConfirmDialog } from "../../../components/common/ConfirmDialog";
import { Input } from "../../../components/common/Input";
import { Modal } from "../../../components/common/Modal";
import { Skeleton } from "../../../components/common/Skeleton";
import { useAuthStore } from "../../../stores/authStore";
import { formatCurrency } from "../../../utils/formatters";

const getPayload = (response) => response?.data ?? response;
const getId = (record) => record?._id || record?.payrollId || record?.id;
const getEmployeeId = (employee) => (
  employee?._id?._id
  || employee?._id
  || employee?.employeeId?._id
  || employee?.employeeId
  || employee?.id
);
const statusVariant = (status) => ({
  draft: "warning",
  processed: "info",
  paid: "success",
}[status] || "default");
const monthName = (month) => new Intl.DateTimeFormat("en", { month: "long" }).format(new Date(2020, month - 1, 1));

export function PayrollPage() {
  const role = useAuthStore((state) => state.user?.role?.toLowerCase());
  const canManage = ["company_owner", "hr_manager"].includes(role);
  const now = new Date();
  const [payrolls, setPayrolls] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [month, setMonth] = useState(String(now.getMonth() + 1));
  const [year, setYear] = useState(String(now.getFullYear()));
  const [statusFilter, setStatusFilter] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isRunOpen, setIsRunOpen] = useState(false);
  const [selectedPayroll, setSelectedPayroll] = useState(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editForm, setEditForm] = useState({
    basicSalary: "",
    allowances: "",
    deductions: "",
    overtimePay: "",
    totalDaysWorked: "",
    totalLeaves: "",
  });

  const employeeNameById = useMemo(() => {
    const map = {};
    employees.forEach((emp) => {
      const id = String(getEmployeeId(emp) || "");
      if (!id) return;
      map[id] =
        emp.name
        || `${emp.userId?.firstName || emp.firstName || ""} ${emp.userId?.lastName || emp.lastName || ""}`.trim()
        || emp.email
        || emp.employeeCode
        || id.slice(-8);
    });
    return map;
  }, [employees]);

  const resolveEmployeeLabel = (record) => {
    const populated = record?.employeeId;
    if (populated && typeof populated === "object") {
      return (
        populated.name
        || `${populated.firstName || ""} ${populated.lastName || ""}`.trim()
        || populated.employeeCode
        || employeeNameById[String(populated._id || populated.id || "")]
        || "Employee"
      );
    }
    const id = String(populated || "");
    return employeeNameById[id] || (id ? id.slice(-8) : "Not available");
  };

  const loadPayroll = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const requests = [
        payrollApi.getAll({
          month: Number(month),
          year: Number(year),
          status: statusFilter || undefined,
        }),
      ];
      if (canManage) requests.push(employeeApi.getEmployees());
      const [payrollResponse, employeeResponse] = await Promise.all(requests);
      const payrollData = getPayload(payrollResponse);
      setPayrolls(Array.isArray(payrollData) ? payrollData : payrollData?.payrolls || []);
      if (canManage) {
        const employeeData = getPayload(employeeResponse);
        setEmployees(Array.isArray(employeeData) ? employeeData : employeeData?.employees || []);
      }
    } catch (requestError) {
      setError(requestError.message || "Could not load payroll records.");
    } finally {
      setIsLoading(false);
    }
  }, [canManage, month, statusFilter, year]);

  useEffect(() => {
    loadPayroll();
  }, [loadPayroll]);

  const activeEmployees = useMemo(
    () => employees.filter((employee) => employee.status === "active" && getEmployeeId(employee)),
    [employees]
  );
  const pendingNet = payrolls
    .filter((record) => record.status !== "paid")
    .reduce((total, record) => total + (Number(record.netSalary) || 0), 0);
  const paidNet = payrolls
    .filter((record) => record.status === "paid")
    .reduce((total, record) => total + (Number(record.netSalary) || 0), 0);

  const generatePayroll = async () => {
    const period = `${year}-${String(month).padStart(2, "0")}`;
    setIsGenerating(true);
    setError("");
    setNotice("");
    try {
      const response = await payrollApi.run({
        month: Number(month),
        year: Number(year),
      });
      const outcome = getPayload(response);
      setIsRunOpen(false);

      if (outcome?.queued) {
        setNotice(`Payroll run for ${period} was queued for background processing.`);
      } else {
        const result = outcome?.result || {};
        const processed = Number(result.processedCount || 0);
        const skipped = Number(result.skippedCount || 0);
        if (processed > 0) {
          setNotice(`Created payroll for ${processed} active employee(s) for ${period}${skipped ? ` (${skipped} already existed)` : ""}.`);
        } else {
          setNotice(`No new payroll records were needed for ${period}. Existing records were left unchanged.`);
        }
      }
      await loadPayroll();
    } catch (requestError) {
      setError(requestError.message || "Could not run payroll.");
    } finally {
      setIsGenerating(false);
    }
  };

  const changeStatus = async (record, status) => {
    setError("");
    setNotice("");
    try {
      await payrollApi.updateStatus(getId(record), status);
      setNotice(status === "processed" ? "Payroll processed and employee notified." : "Payroll marked as paid.");
      await loadPayroll();
    } catch (requestError) {
      setError(requestError.message || "Could not update payroll status.");
    }
  };

  const openPayslip = async (record) => {
    setError("");
    try {
      const response = await payrollApi.getOne(getId(record));
      const payload = getPayload(response);
      setSelectedPayroll(payload?.payroll || payload);
      setIsDetailOpen(true);
    } catch (requestError) {
      setError(requestError.message || "Could not load this payslip.");
    }
  };

  const openEditPayslip = (record) => {
    setEditForm({
      basicSalary: String(record.basicSalary ?? ""),
      allowances: String(record.allowances ?? 0),
      deductions: String(record.deductions ?? 0),
      overtimePay: String(record.overtimePay ?? 0),
      totalDaysWorked: String(record.totalDaysWorked ?? 0),
      totalLeaves: String(record.totalLeaves ?? 0),
    });
    setSelectedPayroll(record);
    setIsEditOpen(true);
  };

  const savePayslipEdit = async (event) => {
    event.preventDefault();
    if (!selectedPayroll) return;
    setIsSavingEdit(true);
    setError("");
    try {
      const payload = {
        basicSalary: Number(editForm.basicSalary) || 0,
        allowances: Number(editForm.allowances) || 0,
        deductions: Number(editForm.deductions) || 0,
        overtimePay: Number(editForm.overtimePay) || 0,
        totalDaysWorked: Number(editForm.totalDaysWorked) || 0,
        totalLeaves: Number(editForm.totalLeaves) || 0,
      };
      await payrollApi.update(getId(selectedPayroll), payload);
      setNotice("Payslip updated.");
      setIsEditOpen(false);
      await loadPayroll();
    } catch (requestError) {
      setError(requestError.message || "Could not update payslip.");
    } finally {
      setIsSavingEdit(false);
    }
  };

  const deletePayroll = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setError("");
    setNotice("");
    try {
      await payrollApi.remove(getId(deleteTarget));
      setNotice("Payroll record deleted.");
      setDeleteTarget(null);
      await loadPayroll();
    } catch (requestError) {
      setError(requestError.message || "Could not delete payroll record.");
    } finally {
      setIsDeleting(false);
    }
  };

  const printPayslip = () => window.print();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-3 border-b border-slate-200">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-slate-900">Payroll</h1>
          <p className="mt-0.5 text-xs text-slate-500">Salary runs and individual payslips.</p>
        </div>
        <div className="flex gap-2">
          {canManage && <Button size="sm" onClick={() => setIsRunOpen(true)} leftIcon={<Play className="h-4 w-4" />}>Run Payroll</Button>}
        </div>
      </div>

      {error && <Alert type="error" message={error} />}
      {notice && <Alert type="success" message={notice} onClose={() => setNotice("")} />}

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Payroll Records", value: payrolls.length },
          { label: "Pending Net", value: formatCurrency(pendingNet) },
          { label: "Paid Net", value: formatCurrency(paidNet) },
        ].map((item, idx) => (
          <div key={idx} className="surface-card p-3">
            <span className="text-[11px] font-medium text-slate-400 block">{item.label}</span>
            <span className="text-lg font-semibold text-slate-900 font-mono block mt-1">{item.value}</span>
          </div>
        ))}
      </div>

      <section className="surface-card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-slate-500" />
            <h2 className="text-sm font-semibold text-slate-900">Monthly payroll records</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <select value={month} onChange={(event) => setMonth(event.target.value)} aria-label="Payroll month" className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs">
              {Array.from({ length: 12 }, (_, index) => index + 1).map((value) => <option key={value} value={value}>{monthName(value)}</option>)}
            </select>
            <input aria-label="Payroll year" type="number" min="2000" max="9999" value={year} onChange={(event) => setYear(event.target.value)} className="w-24 rounded-lg border border-slate-200 px-3 py-2 text-xs" />
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Payroll status" className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs">
              <option value="">All statuses</option>
              <option value="draft">Draft</option>
              <option value="processed">Processed</option>
              <option value="paid">Paid</option>
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500">
              <tr>
                {canManage && <th className="px-4 py-3">Employee</th>}
                <th className="px-4 py-3">Period</th>
                <th className="px-4 py-3">Basic</th>
                <th className="px-4 py-3">Allowances</th>
                <th className="px-4 py-3">Deductions</th>
                <th className="px-4 py-3">Net pay</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr><td colSpan={canManage ? 8 : 7} className="p-5"><Skeleton className="h-8 w-full" /></td></tr>
              ) : payrolls.length === 0 ? (
                <tr><td colSpan={canManage ? 8 : 7} className="px-4 py-10 text-center text-slate-500">No payroll records exist for this period.</td></tr>
              ) : payrolls.map((record) => (
                <tr key={getId(record)}>
                  {canManage && <td className="px-4 py-3 font-medium text-slate-800">{resolveEmployeeLabel(record)}</td>}
                  <td className="px-4 py-3 font-medium text-slate-800">{monthName(record.month)} {record.year}</td>
                  <td className="px-4 py-3">{formatCurrency(record.basicSalary)}</td>
                  <td className="px-4 py-3">{formatCurrency(record.allowances)}</td>
                  <td className="px-4 py-3">{formatCurrency(record.deductions)}</td>
                  <td className="px-4 py-3 font-semibold text-slate-900">{formatCurrency(record.netSalary)}</td>
                  <td className="px-4 py-3"><Badge size="sm" variant={statusVariant(record.status)}>{record.status}</Badge></td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1">
                      <Button size="sm" variant="outline" onClick={() => openPayslip(record)} leftIcon={<Eye className="h-3.5 w-3.5" />}>Payslip</Button>
                      {canManage && record.status === "draft" && (
                        <Button size="sm" variant="secondary" onClick={() => openEditPayslip(record)} leftIcon={<Pencil className="h-3 w-3" />}>
                          Edit
                        </Button>
                      )}
                      {canManage && record.status === "draft" && <Button size="sm" onClick={() => changeStatus(record, "processed")}>Process</Button>}
                      {canManage && record.status === "processed" && <Button size="sm" variant="success" onClick={() => changeStatus(record, "paid")} leftIcon={<Wallet className="h-3.5 w-3.5" />}>Mark paid</Button>}
                      {canManage && record.status === "draft" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setDeleteTarget(record)}
                          leftIcon={<Trash2 className="h-3 w-3" />}
                        >
                          Delete
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {canManage && (
        <Modal
          isOpen={isRunOpen}
          onClose={() => setIsRunOpen(false)}
          title="Generate monthly payroll"
          description="Creates a draft payroll record for each active employee who does not already have one for this month."
          footer={<><Button variant="outline" onClick={() => setIsRunOpen(false)}>Cancel</Button><Button onClick={generatePayroll} isLoading={isGenerating}>Generate records</Button></>}
        >
          <div className="space-y-3 text-sm text-slate-700">
            <p><strong>Period:</strong> {monthName(Number(month))} {year}</p>
            <p><strong>Active employees:</strong> {activeEmployees.length}</p>
            <p className="text-xs leading-5 text-slate-500">Each employee's current base salary is used. Open a draft payslip and use Edit to set allowances, deductions, overtime, and days worked before processing.</p>
            {activeEmployees.length === 0 && <Alert type="error" message="No active employee records are available to generate payroll." />}
          </div>
        </Modal>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={deletePayroll}
        isLoading={isDeleting}
        title="Delete payroll record"
        message="Delete this draft payroll record? This cannot be undone."
        confirmText="Confirm Delete"
      />

      <Modal
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        title="Payslip"
        description={selectedPayroll ? `${resolveEmployeeLabel(selectedPayroll)} · ${monthName(selectedPayroll.month)} ${selectedPayroll.year}` : ""}
        footer={<><Button variant="outline" onClick={() => setIsDetailOpen(false)}>Close</Button><Button onClick={printPayslip} leftIcon={<FileDown className="h-4 w-4" />}>Print / save PDF</Button></>}
      >
        {selectedPayroll && (
          <div className="space-y-5 print:p-0">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div><p className="text-xs text-slate-500">Payroll status</p><Badge variant={statusVariant(selectedPayroll.status)}>{selectedPayroll.status}</Badge></div>
              <div className="text-right"><p className="text-xs text-slate-500">Days worked / leave</p><p className="font-semibold">{selectedPayroll.totalDaysWorked ?? 0} / {selectedPayroll.totalLeaves ?? 0}</p></div>
            </div>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-slate-600">Basic salary</span><span>{formatCurrency(selectedPayroll.basicSalary)}</span></div>
              <div className="flex justify-between"><span className="text-slate-600">Allowances</span><span>{formatCurrency(selectedPayroll.allowances)}</span></div>
              <div className="flex justify-between"><span className="text-slate-600">Overtime pay</span><span>{formatCurrency(selectedPayroll.overtimePay)}</span></div>
              <div className="flex justify-between border-b border-slate-200 pb-3"><span className="text-slate-600">Deductions</span><span>− {formatCurrency(selectedPayroll.deductions)}</span></div>
              <div className="flex justify-between text-base font-bold"><span>Net salary</span><span>{formatCurrency(selectedPayroll.netSalary)}</span></div>
            </div>
            {selectedPayroll.paidAt && <p className="text-xs text-slate-500">Paid on {new Date(selectedPayroll.paidAt).toLocaleDateString()}</p>}
          </div>
        )}
      </Modal>

      <Modal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="Edit draft payslip"
        description={selectedPayroll ? resolveEmployeeLabel(selectedPayroll) : ""}
        size="md"
      >
        <form onSubmit={savePayslipEdit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Basic salary (PKR)" type="number" min="0" value={editForm.basicSalary} onChange={(e) => setEditForm({ ...editForm, basicSalary: e.target.value })} required />
            <Input label="Allowances (PKR)" type="number" min="0" value={editForm.allowances} onChange={(e) => setEditForm({ ...editForm, allowances: e.target.value })} />
            <Input label="Overtime pay (PKR)" type="number" min="0" value={editForm.overtimePay} onChange={(e) => setEditForm({ ...editForm, overtimePay: e.target.value })} />
            <Input label="Deductions (PKR)" type="number" min="0" value={editForm.deductions} onChange={(e) => setEditForm({ ...editForm, deductions: e.target.value })} />
            <Input label="Days worked" type="number" min="0" value={editForm.totalDaysWorked} onChange={(e) => setEditForm({ ...editForm, totalDaysWorked: e.target.value })} />
            <Input label="Leave days" type="number" min="0" value={editForm.totalLeaves} onChange={(e) => setEditForm({ ...editForm, totalLeaves: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setIsEditOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" isLoading={isSavingEdit}>Save payslip</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
