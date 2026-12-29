import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Clock3, Plus, RefreshCw, X } from "lucide-react";
import { employeeApi } from "../../employees/api/employeeApi";
import { leaveApi } from "../api/leaveApi";
import { Alert } from "../../../components/common/Alert";
import { Badge } from "../../../components/common/Badge";
import { Button } from "../../../components/common/Button";
import { Input } from "../../../components/common/Input";
import { Modal } from "../../../components/common/Modal";
import { Skeleton } from "../../../components/common/Skeleton";
import { useAuthStore } from "../../../stores/authStore";
import { formatDate } from "../../../utils/formatters";

const getPayload = (response) => response?.data ?? response;
const getLeaveRows = (payload) => (
  Array.isArray(payload) ? payload : payload?.leaves || []
);
const statusVariant = (status) => ({
  approved: "success",
  rejected: "danger",
  pending: "warning",
  cancelled: "default",
}[status] || "default");
const getId = (leave) => leave?._id || leave?.leaveId || leave?.id;

export function LeavesPage() {
  const role = useAuthStore((state) => state.user?.role?.toLowerCase());
  const isReviewer = ["company_owner", "hr_manager"].includes(role);
  const [personalLeaves, setPersonalLeaves] = useState([]);
  const [reviewLeaves, setReviewLeaves] = useState([]);
  const [activeTab, setActiveTab] = useState(isReviewer ? "review" : "mine");
  const [statusFilter, setStatusFilter] = useState("pending");
  const [isApplyOpen, setIsApplyOpen] = useState(false);
  const [isDecisionOpen, setIsDecisionOpen] = useState(false);
  const [decision, setDecision] = useState({ leave: null, action: "" });
  const [form, setForm] = useState({
    leaveType: "annual",
    startDate: "",
    endDate: "",
    reason: "",
  });
  const [approvalNote, setApprovalNote] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [employeeNameById, setEmployeeNameById] = useState({});

  const resolveEmployeeLabel = (leave) => {
    const populated = leave?.employeeId;
    if (populated && typeof populated === "object") {
      return (
        populated.name
        || `${populated.firstName || populated.userId?.firstName || ""} ${populated.lastName || populated.userId?.lastName || ""}`.trim()
        || populated.employeeCode
        || employeeNameById[String(populated._id || populated.id || "")]
        || "Employee"
      );
    }
    const id = String(populated || "");
    return employeeNameById[id] || (id ? id.slice(-8) : "Not available");
  };

  const loadLeaves = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const requests = [leaveApi.getMine()];
      if (isReviewer) {
        requests.push(leaveApi.getAll({
          status: statusFilter || undefined,
          page: 1,
          limit: 50,
        }));
        requests.push(employeeApi.getEmployees({ limit: 200 }));
      }
      const results = await Promise.allSettled(requests);
      if (results[0].status === "fulfilled") {
        setPersonalLeaves(getLeaveRows(getPayload(results[0].value)));
      } else if (!isReviewer) {
        throw results[0].reason;
      } else {
        setPersonalLeaves([]);
      }
      if (isReviewer) {
        if (results[1].status === "rejected") throw results[1].reason;
        setReviewLeaves(getLeaveRows(getPayload(results[1].value)));
        if (results[2]?.status === "fulfilled") {
          const empData = getPayload(results[2].value);
          const list = Array.isArray(empData) ? empData : empData?.employees || [];
          const map = {};
          list.forEach((emp) => {
            const id = String(emp._id || emp.employeeId || emp.id || "");
            if (!id) return;
            map[id] =
              emp.name
              || `${emp.userId?.firstName || emp.firstName || ""} ${emp.userId?.lastName || emp.lastName || ""}`.trim()
              || emp.email
              || emp.employeeCode
              || id.slice(-8);
          });
          setEmployeeNameById(map);
        }
      }
    } catch (requestError) {
      setError(requestError.message || "Could not load leave requests.");
    } finally {
      setIsLoading(false);
    }
  }, [isReviewer, statusFilter]);

  useEffect(() => {
    loadLeaves();
  }, [loadLeaves]);

  const requestedDays = useMemo(
    () => personalLeaves.reduce((sum, leave) => sum + (Number(leave.totalDays) || 0), 0),
    [personalLeaves]
  );

  const submitLeave = async (event) => {
    event.preventDefault();
    setIsSaving(true);
    setError("");
    setNotice("");
    try {
      await leaveApi.apply(form);
      setNotice("Your leave request has been submitted.");
      setForm({ leaveType: "annual", startDate: "", endDate: "", reason: "" });
      setIsApplyOpen(false);
      await loadLeaves();
    } catch (requestError) {
      setError(requestError.message || "Could not submit the leave request.");
    } finally {
      setIsSaving(false);
    }
  };

  const cancelLeave = async (leave) => {
    setIsSaving(true);
    setError("");
    setNotice("");
    try {
      await leaveApi.cancel(getId(leave));
      setNotice("The pending leave request was cancelled.");
      await loadLeaves();
    } catch (requestError) {
      setError(requestError.message || "Could not cancel this leave request.");
    } finally {
      setIsSaving(false);
    }
  };

  const submitDecision = async (event) => {
    event.preventDefault();
    if (!decision.leave) return;
    setIsSaving(true);
    setError("");
    setNotice("");
    try {
      const method = decision.action === "approve" ? leaveApi.approve : leaveApi.reject;
      await method(getId(decision.leave), approvalNote.trim());
      setNotice(`Leave request ${decision.action === "approve" ? "approved" : "rejected"}.`);
      setDecision({ leave: null, action: "" });
      setApprovalNote("");
      setIsDecisionOpen(false);
      await loadLeaves();
    } catch (requestError) {
      setError(requestError.message || "Could not update this leave request.");
    } finally {
      setIsSaving(false);
    }
  };

  const rows = activeTab === "review" && isReviewer ? reviewLeaves : personalLeaves;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-3 border-b border-slate-200">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-slate-900">Leaves</h1>
          <p className="mt-0.5 text-xs text-slate-500">Request time off and review approvals.</p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => setIsApplyOpen(true)} leftIcon={<Plus className="h-4 w-4" />}>Apply for Leave</Button>
        </div>
      </div>

      {error && <Alert type="error" message={error} />}
      {notice && <Alert type="success" message={notice} onClose={() => setNotice("")} />}

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "My Requests", value: personalLeaves.length },
          { label: "Pending", value: personalLeaves.filter((leave) => leave.status === "pending").length },
          { label: "Total Days", value: requestedDays },
        ].map((item, idx) => (
          <div key={idx} className="surface-card p-3">
            <span className="text-[11px] font-medium text-slate-400 block">{item.label}</span>
            <span className="text-lg font-semibold text-slate-900 font-mono block mt-1">{item.value}</span>
          </div>
        ))}
      </div>

      <section className="surface-card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          {isReviewer ? (
            <div className="flex gap-2">
              <button type="button" onClick={() => setActiveTab("review")} className={`rounded-lg px-3 py-2 text-xs font-semibold ${activeTab === "review" ? "bg-slate-900 text-white" : "text-slate-500 hover:bg-slate-100"}`}>Approval queue</button>
              <button type="button" onClick={() => setActiveTab("mine")} className={`rounded-lg px-3 py-2 text-xs font-semibold ${activeTab === "mine" ? "bg-slate-900 text-white" : "text-slate-500 hover:bg-slate-100"}`}>My requests</button>
            </div>
          ) : (
            <h2 className="text-sm font-semibold text-slate-900">My leave requests</h2>
          )}
          {activeTab === "review" && isReviewer && (
            <select
              aria-label="Filter leave request status"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"
            >
              <option value="">All statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="cancelled">Cancelled</option>
            </select>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500">
              <tr>
                {activeTab === "review" && isReviewer && <th className="px-4 py-3">Employee</th>}
                <th className="px-4 py-3">Leave type</th>
                <th className="px-4 py-3">Dates</th>
                <th className="px-4 py-3">Days</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr><td colSpan={activeTab === "review" && isReviewer ? 7 : 6} className="p-5"><Skeleton className="h-8 w-full" /></td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={activeTab === "review" && isReviewer ? 7 : 6} className="px-4 py-10 text-center text-slate-500">
                  <Clock3 className="mx-auto mb-2 h-5 w-5 text-slate-300" />
                  {activeTab === "review" ? "No leave requests match this filter." : "You have not submitted a leave request yet."}
                </td></tr>
              ) : rows.map((leave) => (
                <tr key={getId(leave)}>
                  {activeTab === "review" && isReviewer && <td className="px-4 py-3 font-medium text-slate-800">{resolveEmployeeLabel(leave)}</td>}
                  <td className="px-4 py-3 font-medium capitalize text-slate-800">{leave.leaveType}</td>
                  <td className="px-4 py-3 text-slate-600">{formatDate(leave.startDate)} – {formatDate(leave.endDate)}</td>
                  <td className="px-4 py-3">{leave.totalDays ?? "Not available"}</td>
                  <td className="max-w-xs truncate px-4 py-3 text-slate-600" title={leave.reason}>{leave.reason}</td>
                  <td className="px-4 py-3"><Badge size="sm" variant={statusVariant(leave.status)}>{leave.status}</Badge></td>
                  <td className="px-4 py-3 text-right">
                    {activeTab === "review" && isReviewer && leave.status === "pending" ? (
                      <div className="inline-flex gap-1.5">
                        <Button
                          size="xs"
                          variant="secondary"
                          className="border-emerald-300 text-emerald-800 bg-emerald-50 hover:bg-emerald-100 hover:border-emerald-400 font-semibold"
                          disabled={isSaving}
                          onClick={() => { setDecision({ leave, action: "approve" }); setIsDecisionOpen(true); }}
                          leftIcon={<Check className="h-3 w-3 text-emerald-700" />}
                        >
                          Approve
                        </Button>
                        <Button
                          size="xs"
                          variant="secondary"
                          className="border-slate-200 text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 font-medium"
                          disabled={isSaving}
                          onClick={() => { setDecision({ leave, action: "reject" }); setIsDecisionOpen(true); }}
                          leftIcon={<X className="h-3 w-3 text-slate-400" />}
                        >
                          Reject
                        </Button>
                      </div>
                    ) : activeTab === "mine" && leave.status === "pending" ? (
                      <Button size="sm" variant="outline" disabled={isSaving} onClick={() => cancelLeave(leave)}>Cancel request</Button>
                    ) : <span className="text-slate-500">Not available</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Modal
        isOpen={isApplyOpen}
        onClose={() => setIsApplyOpen(false)}
        title="Apply for leave"
        description="Your request will be sent to your workspace HR team."
        footer={<><Button variant="outline" onClick={() => setIsApplyOpen(false)}>Cancel</Button><Button type="submit" form="leave-application-form" isLoading={isSaving}>Submit request</Button></>}
      >
        <form id="leave-application-form" onSubmit={submitLeave} className="space-y-4">
          <label className="block text-xs font-semibold text-slate-700">
            Leave type
            <select value={form.leaveType} onChange={(event) => setForm((old) => ({ ...old, leaveType: event.target.value }))} className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
              <option value="annual">Annual</option>
              <option value="casual">Casual</option>
              <option value="sick">Sick</option>
              <option value="maternity">Maternity</option>
              <option value="unpaid">Unpaid</option>
            </select>
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Start date" type="date" required value={form.startDate} onChange={(event) => setForm((old) => ({ ...old, startDate: event.target.value }))} />
            <Input label="End date" type="date" required min={form.startDate} value={form.endDate} onChange={(event) => setForm((old) => ({ ...old, endDate: event.target.value }))} />
          </div>
          <label className="block text-xs font-semibold text-slate-700">
            Reason
            <textarea required maxLength={1000} rows={4} value={form.reason} onChange={(event) => setForm((old) => ({ ...old, reason: event.target.value }))} className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-800/20" />
          </label>
        </form>
      </Modal>

      <Modal
        isOpen={isDecisionOpen}
        onClose={() => setIsDecisionOpen(false)}
        title={`${decision.action === "approve" ? "Approve" : "Reject"} leave request`}
        description="Add an optional note for the employee."
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsDecisionOpen(false)}>Cancel</Button>
            <Button
              variant={decision.action === "approve" ? "primary" : "secondary"}
              className={decision.action === "reject" ? "border-rose-200 text-rose-700 bg-rose-50 hover:bg-rose-100 hover:border-rose-300 font-semibold" : ""}
              type="submit"
              form="leave-decision-form"
              isLoading={isSaving}
            >
              {decision.action === "approve" ? "Confirm Approval" : "Confirm Rejection"}
            </Button>
          </>
        }
      >
        <form id="leave-decision-form" onSubmit={submitDecision}>
          <label className="block text-xs font-semibold text-slate-700">
            Manager note
            <textarea maxLength={500} rows={4} value={approvalNote} onChange={(event) => setApprovalNote(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-800/20" />
          </label>
        </form>
      </Modal>
    </div>
  );
}
