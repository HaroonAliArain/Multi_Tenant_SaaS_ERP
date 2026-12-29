import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  Search,
  Filter,
  UserPlus,
  Mail,
  ChevronLeft,
  ChevronRight,
  Eye,
  Building,
  Briefcase,
  Calendar,
  X,
} from "lucide-react";
import { employeeApi } from "../api/employeeApi";
import { departmentApi } from "../../departments/api/departmentApi";
import { designationApi } from "../../designations/api/designationApi";
import { authApi } from "../../auth/api/authApi";
import { Button } from "../../../components/common/Button";
import { Input } from "../../../components/common/Input";
import { Badge } from "../../../components/common/Badge";
import { Modal } from "../../../components/common/Modal";
import { Alert } from "../../../components/common/Alert";
import { Skeleton } from "../../../components/common/Skeleton";
import { useAuthStore } from "../../../stores/authStore";
import { formatDate } from "../../../utils/formatters";

const getEmployeeDocumentId = (employee) => {
  const id = employee?._id?._id
    || employee?._id
    || employee?.employeeId?._id
    || employee?.employeeId
    || employee?.id;
  return typeof id === "string" ? id : id?.toString?.() || "";
};

export function EmployeesPage() {
  const currentUser = useAuthStore((state) => state.user);
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [search, setSearch] = useState("");
  const [selectedDept, setSelectedDept] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");

  // Invite Modal State
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("employee");
  const [inviteDept, setInviteDept] = useState("");
  const [inviteDesig, setInviteDesig] = useState("");
  const [inviteLoading, setInviteLoading] = useState(false);
  const [inviteSuccess, setInviteSuccess] = useState(null);
  const [inviteError, setInviteError] = useState(null);
  const [pendingInvites, setPendingInvites] = useState([]);
  const [invitesLoading, setInvitesLoading] = useState(false);

  const fetchEmployees = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await employeeApi.getEmployees({
        page: pagination.page,
        limit: pagination.limit,
        search: search.trim() || undefined,
        departmentId: selectedDept || undefined,
        status: selectedStatus || undefined,
      });

      const data = res.data || res;
      setEmployees(data.employees || []);
      if (data.pagination) {
        setPagination((prev) => ({
          ...prev,
          total: data.pagination.total || 0,
          totalPages: data.pagination.totalPages || data.pagination.pages || 1,
        }));
      }
    } catch (err) {
      setError(err.message || "Failed to load employee directory.");
    } finally {
      setIsLoading(false);
    }
  }, [pagination.page, pagination.limit, search, selectedDept, selectedStatus]);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  const loadPendingInvites = useCallback(async () => {
    setInvitesLoading(true);
    try {
      const res = await authApi.listInvites();
      const data = res?.data ?? res;
      setPendingInvites(Array.isArray(data?.invites) ? data.invites : Array.isArray(data) ? data : []);
    } catch {
      setPendingInvites([]);
    } finally {
      setInvitesLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPendingInvites();
  }, [loadPendingInvites]);

  useEffect(() => {
    const fetchMetadata = async () => {
      try {
        const [deptRes, desigRes] = await Promise.allSettled([
          departmentApi.getDepartments(),
          designationApi.getDesignations(),
        ]);
        if (deptRes.status === "fulfilled") {
          setDepartments(deptRes.value.data?.departments || deptRes.value.data || []);
        }
        if (desigRes.status === "fulfilled") {
          setDesignations(desigRes.value.data?.designations || desigRes.value.data || []);
        }
      } catch {
        // Fallback gracefully
      }
    };
    fetchMetadata();
  }, []);

  const handleSendInvite = async (e) => {
    e.preventDefault();
    if (!inviteEmail) {
      setInviteError("Please provide an employee email address.");
      return;
    }

    setInviteLoading(true);
    setInviteError(null);
    setInviteSuccess(null);

    try {
      const res = await authApi.inviteEmployee?.({
        email: inviteEmail.trim(),
        role: inviteRole,
        departmentId: inviteDept || undefined,
        designationId: inviteDesig || undefined,
      }) || await employeeApi.createEmployee({
        email: inviteEmail.trim(),
        role: inviteRole,
      });

      setInviteSuccess(`Invitation successfully sent to ${inviteEmail}`);
      setInviteEmail("");
      setTimeout(() => {
        setIsInviteOpen(false);
        setInviteSuccess(null);
        fetchEmployees();
        loadPendingInvites();
      }, 1800);
    } catch (err) {
      setInviteError(err.message || "Failed to send invitation. Please verify permissions.");
    } finally {
      setInviteLoading(false);
    }
  };

  const cancelInvite = async (inviteId) => {
    if (!inviteId) return;
    try {
      await authApi.cancelInvite(inviteId);
      await loadPendingInvites();
    } catch (err) {
      setError(err.message || "Could not cancel invitation.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-3 border-b border-slate-200">
        <div>
          <h1 className="text-lg font-semibold text-slate-900 tracking-tight">
            Staff
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Team directory and role assignments.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            onClick={() => setIsInviteOpen(true)}
            leftIcon={<UserPlus className="w-4 h-4" />}
          >
            Invite Staff
          </Button>
        </div>
      </div>

      {error && (
        <Alert
          type="error"
          message={error}
          onClose={() => setError(null)}
        />
      )}

      {/* Filter and Search Bar */}
      <div className="surface-card p-3 flex flex-col md:flex-row gap-2.5">
        <div className="flex-1 relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, email, or employee code..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPagination((p) => ({ ...p, page: 1 }));
            }}
            className="w-full h-8 pl-8 pr-3 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-slate-900 text-slate-900 placeholder:text-slate-400"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedDept}
            onChange={(e) => {
              setSelectedDept(e.target.value);
              setPagination((p) => ({ ...p, page: 1 }));
            }}
            aria-label="Filter by department"
            className="h-8 text-xs px-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:border-slate-900"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d._id} value={d._id}>
                {d.name}
              </option>
            ))}
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => {
              setSelectedStatus(e.target.value);
              setPagination((p) => ({ ...p, page: 1 }));
            }}
            aria-label="Filter by employment status"
            className="h-8 text-xs px-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:border-slate-900"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="terminated">Terminated</option>
          </select>

          {(search || selectedDept || selectedStatus) && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setSelectedDept("");
                setSelectedStatus("");
                setPagination((p) => ({ ...p, page: 1 }));
              }}
              className="text-xs text-slate-500 hover:text-slate-800 p-1 flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {(invitesLoading || pendingInvites.length > 0) && (
        <div className="surface-card overflow-hidden">
          <div className="p-3.5 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wide">Pending Invites</h2>
            <Button size="xs" variant="secondary" onClick={loadPendingInvites} disabled={invitesLoading}>
              Refresh
            </Button>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {invitesLoading && pendingInvites.length === 0 ? (
              <div className="p-4 text-slate-500">Loading invites...</div>
            ) : pendingInvites.length === 0 ? (
              <div className="p-4 text-slate-500">No pending invitations.</div>
            ) : (
              pendingInvites.map((invite) => {
                const inviteId = invite._id || invite.id;
                return (
                  <div key={inviteId || invite.email} className="p-3.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-900">{invite.email}</p>
                      <p className="text-[11px] text-slate-500 capitalize">
                        {(invite.role || "employee").replaceAll("_", " ")}
                        {invite.expiresAt ? ` · expires ${formatDate(invite.expiresAt)}` : ""}
                      </p>
                    </div>
                    <Button size="xs" variant="outline" onClick={() => cancelInvite(inviteId)}>
                      Cancel
                    </Button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Employee Data Grid */}
      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="table-header">
              <tr>
                <th className="px-3.5 py-2.5">Employee</th>
                <th className="px-3.5 py-2.5">Code</th>
                <th className="px-3.5 py-2.5">Department</th>
                <th className="px-3.5 py-2.5">Designation</th>
                <th className="px-3.5 py-2.5">Status</th>
                <th className="px-3.5 py-2.5">Joining Date</th>
                <th className="px-3.5 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td className="px-3.5 py-2.5"><Skeleton className="h-4 w-32" /></td>
                    <td className="px-3.5 py-2.5"><Skeleton className="h-4 w-16" /></td>
                    <td className="px-3.5 py-2.5"><Skeleton className="h-4 w-24" /></td>
                    <td className="px-3.5 py-2.5"><Skeleton className="h-4 w-28" /></td>
                    <td className="px-3.5 py-2.5"><Skeleton className="h-4 w-14" /></td>
                    <td className="px-3.5 py-2.5"><Skeleton className="h-4 w-20" /></td>
                    <td className="px-3.5 py-2.5 text-right"><Skeleton className="h-4 w-12 ml-auto" /></td>
                  </tr>
                ))
              ) : employees.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-4 py-12 text-center text-slate-500">
                    <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="font-semibold text-slate-700">No employees found</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {search || selectedDept || selectedStatus
                        ? "Try clearing your filters or search terms."
                        : "Begin by inviting your first team member."}
                    </p>
                  </td>
                </tr>
              ) : (
                employees.map((emp) => {
                  const userRecord = emp.userId || {};
                  const fullName = emp.name || `${userRecord.firstName || ""} ${userRecord.lastName || ""}`.trim() || userRecord.name || "Team Member";
                  const email = emp.email || userRecord.email || "—";
                  const deptName = emp.departmentName || emp.departmentId?.name || "—";
                  const desigTitle = emp.designationTitle || emp.designationId?.title || "—";
                  const employeeDocumentId = getEmployeeDocumentId(emp);

                  const isCurrent = (userRecord._id || userRecord.id || emp.userId?._id || emp.userId) === (currentUser?._id || currentUser?.userId || currentUser?.id);
                  const avatarPhoto = emp.profilePhoto || userRecord.profilePhoto || (isCurrent ? currentUser?.profilePhoto : null);

                  return (
                    <tr key={emp.employeeId || emp._id} className="table-row">
                      <td className="px-3.5 py-2.5">
                        <div className="flex items-center gap-2.5">
                          {avatarPhoto ? (
                            <img
                              src={avatarPhoto}
                              alt={fullName}
                              className="w-7 h-7 rounded-full object-cover shrink-0 border border-slate-200"
                            />
                          ) : (
                            <div className="w-7 h-7 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-[10px] uppercase shrink-0">
                              {fullName[0] || "U"}
                            </div>
                          )}
                          <div>
                            <p className="font-semibold text-slate-900">{fullName}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3.5 py-2.5 font-mono text-slate-600 font-medium">
                        {emp.employeeCode || "—"}
                      </td>
                      <td className="px-3.5 py-2.5 text-slate-700 font-medium">
                        {deptName}
                      </td>
                      <td className="px-3.5 py-2.5 text-slate-700">
                        {desigTitle}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge
                          variant={
                            emp.status === "active"
                              ? "success"
                              : emp.status === "inactive"
                              ? "warning"
                              : "danger"
                          }
                          size="sm"
                        >
                          {emp.status || "active"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-slate-500">
                        {formatDate(emp.joiningDate || emp.createdAt)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {employeeDocumentId ? (
                          <Link
                            to={`/employees/${encodeURIComponent(employeeDocumentId)}`}
                            className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 font-medium text-xs p-1 rounded hover:bg-slate-100"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View</span>
                          </Link>
                        ) : (
                          <span className="text-[11px] text-rose-600" title="Employee record is missing its document ID">
                            Unavailable
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Server Pagination Bar */}
        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
          <span>
            Showing {employees.length} of {pagination.total || employees.length} employees
          </span>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page <= 1 || isLoading}
              onClick={() => setPagination((p) => ({ ...p, page: p.page - 1 }))}
              leftIcon={<ChevronLeft className="w-3.5 h-3.5" />}
            >
              Previous
            </Button>
            <span className="font-medium text-slate-700">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page >= pagination.totalPages || isLoading}
              onClick={() => setPagination((p) => ({ ...p, page: p.page + 1 }))}
              rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
            >
              Next
            </Button>
          </div>
        </div>
      </div>

      {/* Invite Employee Modal */}
      <Modal
        isOpen={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
        title="Invite New Employee"
        description="Dispatches a secure workspace activation token via email"
        size="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setIsInviteOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleSendInvite} isLoading={inviteLoading}>
              Dispatch Invitation
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {inviteError && <Alert type="error" message={inviteError} />}
          {inviteSuccess && <Alert type="success" message={inviteSuccess} />}

          <Input
            label="Corporate Email Address"
            type="email"
            required
            placeholder="colleague@company.com"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            leftIcon={<Mail className="w-4 h-4" />}
          />

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
              Access Role
            </label>
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-slate-900"
            >
              <option value="employee">Standard Employee</option>
              <option value="hr_manager">HR Manager</option>
              <option value="project_manager">Project Manager</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                Department
              </label>
              <select
                value={inviteDept}
                onChange={(e) => setInviteDept(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-slate-900"
              >
                <option value="">Select Department</option>
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                Designation
              </label>
              <select
                value={inviteDesig}
                onChange={(e) => setInviteDesig(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-slate-900"
              >
                <option value="">Select Title</option>
                {designations.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.title}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
