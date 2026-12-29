import { useState, useEffect, useCallback, useMemo } from "react";
import {
  Building2,
  Briefcase,
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  Pencil,
  Trash2,
  Layers,
  Filter,
} from "lucide-react";
import { departmentApi } from "../api/departmentApi";
import { designationApi } from "../../designations/api/designationApi";
import { Button } from "../../../components/common/Button";
import { Input } from "../../../components/common/Input";
import { Badge } from "../../../components/common/Badge";
import { Modal } from "../../../components/common/Modal";
import { ConfirmDialog } from "../../../components/common/ConfirmDialog";
import { Alert } from "../../../components/common/Alert";
import { Skeleton } from "../../../components/common/Skeleton";

export function DepartmentsPage() {
  const [activeTab, setActiveTab] = useState("departments"); // 'departments' | 'designations'

  // Data states
  const [departments, setDepartments] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionSuccess, setActionSuccess] = useState(null);

  // Search & Filter
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [deptFilter, setDeptFilter] = useState("ALL");

  // Department Modal State
  const [isDeptModalOpen, setIsDeptModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [deptForm, setDeptForm] = useState({ name: "", description: "", parentDepartmentId: "" });
  const [deptSubmitting, setDeptSubmitting] = useState(false);
  const [deptModalError, setDeptModalError] = useState(null);

  // Designation Modal State
  const [isDesigModalOpen, setIsDesigModalOpen] = useState(false);
  const [editingDesig, setEditingDesig] = useState(null);
  const [desigForm, setDesigForm] = useState({ title: "", departmentId: "", level: 1 });
  const [desigSubmitting, setDesigSubmitting] = useState(false);
  const [desigModalError, setDesigModalError] = useState(null);

  // Delete Confirm State
  const [deleteTarget, setDeleteTarget] = useState(null); // { type: 'department'|'designation', id: string, name: string }
  const [isDeleting, setIsDeleting] = useState(false);

  // Fetch initial data
  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [deptRes, desigRes] = await Promise.all([
        departmentApi.getDepartments(),
        designationApi.getDesignations(),
      ]);

      const deptList = deptRes.data || deptRes || [];
      const desigList = desigRes.data || desigRes || [];

      setDepartments(Array.isArray(deptList) ? deptList : []);
      setDesignations(Array.isArray(desigList) ? desigList : []);
    } catch (err) {
      setError(err.message || "Failed to load organizational units.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Clear success notification after 4s
  useEffect(() => {
    if (actionSuccess) {
      const timer = setTimeout(() => setActionSuccess(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [actionSuccess]);

  // Department Map for lookup
  const departmentMap = useMemo(() => {
    const map = {};
    departments.forEach((d) => {
      const id = d.departmentId || d._id;
      map[id] = d.name;
    });
    return map;
  }, [departments]);

  // Filtered Departments
  const filteredDepartments = useMemo(() => {
    return departments.filter((d) => {
      const matchesSearch =
        d.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        d.description?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus =
        statusFilter === "ALL"
          ? true
          : statusFilter === "ACTIVE"
          ? d.isActive === true
          : d.isActive === false;
      return matchesSearch && matchesStatus;
    });
  }, [departments, searchTerm, statusFilter]);

  // Filtered Designations
  const filteredDesignations = useMemo(() => {
    return designations.filter((des) => {
      const matchesSearch = des.title?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus =
        statusFilter === "ALL"
          ? true
          : statusFilter === "ACTIVE"
          ? des.isActive === true
          : des.isActive === false;
      const desDeptId = des.departmentId?._id || des.departmentId;
      const matchesDept = deptFilter === "ALL" || desDeptId === deptFilter;
      return matchesSearch && matchesStatus && matchesDept;
    });
  }, [designations, searchTerm, statusFilter, deptFilter]);

  // --- Department Actions ---
  const handleOpenDeptModal = (dept = null) => {
    setEditingDept(dept);
    if (dept) {
      setDeptForm({
        name: dept.name || "",
        description: dept.description || "",
        parentDepartmentId: dept.parentDepartmentId || "",
      });
    } else {
      setDeptForm({ name: "", description: "", parentDepartmentId: "" });
    }
    setDeptModalError(null);
    setIsDeptModalOpen(true);
  };

  const handleSaveDepartment = async (e) => {
    e.preventDefault();
    if (!deptForm.name.trim()) {
      setDeptModalError("Department name is required.");
      return;
    }

    setDeptSubmitting(true);
    setDeptModalError(null);

    try {
      const payload = {
        name: deptForm.name.trim(),
        description: deptForm.description.trim() || undefined,
        parentDepartmentId: deptForm.parentDepartmentId || null,
      };

      if (editingDept) {
        const id = editingDept.departmentId || editingDept._id;
        await departmentApi.updateDepartment(id, payload);
        setActionSuccess(`Department "${payload.name}" updated successfully.`);
      } else {
        await departmentApi.createDepartment(payload);
        setActionSuccess(`Department "${payload.name}" created successfully.`);
      }

      setIsDeptModalOpen(false);
      await fetchData();
    } catch (err) {
      setDeptModalError(err.message || "Failed to save department.");
    } finally {
      setDeptSubmitting(false);
    }
  };

  const handleToggleDeptStatus = async (dept) => {
    const id = dept.departmentId || dept._id;
    try {
      const nextStatus = !dept.isActive;
      await departmentApi.updateStatus(id, nextStatus);
      setActionSuccess(`Department "${dept.name}" marked as ${nextStatus ? "active" : "inactive"}.`);
      await fetchData();
    } catch (err) {
      setError(err.message || "Failed to update department status.");
    }
  };

  // --- Designation Actions ---
  const handleOpenDesigModal = (desig = null) => {
    setEditingDesig(desig);
    if (desig) {
      const dId = desig.departmentId?._id || desig.departmentId || "";
      setDesigForm({
        title: desig.title || "",
        departmentId: dId,
        level: Number(desig.level) || 1,
      });
    } else {
      const firstDeptId = departments[0]?.departmentId || departments[0]?._id || "";
      setDesigForm({
        title: "",
        departmentId: firstDeptId,
        level: 1,
      });
    }
    setDesigModalError(null);
    setIsDesigModalOpen(true);
  };

  const handleSaveDesignation = async (e) => {
    e.preventDefault();
    if (!desigForm.title.trim()) {
      setDesigModalError("Designation title is required.");
      return;
    }
    if (!desigForm.departmentId) {
      setDesigModalError("Please select a department.");
      return;
    }

    setDesigSubmitting(true);
    setDesigModalError(null);

    try {
      const payload = {
        title: desigForm.title.trim(),
        departmentId: desigForm.departmentId,
        level: Number(desigForm.level) || 1,
      };

      if (editingDesig) {
        const id = editingDesig.designationId || editingDesig._id;
        await designationApi.updateDesignation(id, payload);
        setActionSuccess(`Designation "${payload.title}" updated successfully.`);
      } else {
        await designationApi.createDesignation(payload);
        setActionSuccess(`Designation "${payload.title}" created successfully.`);
      }

      setIsDesigModalOpen(false);
      await fetchData();
    } catch (err) {
      setDesigModalError(err.message || "Failed to save designation.");
    } finally {
      setDesigSubmitting(false);
    }
  };

  const handleToggleDesigStatus = async (desig) => {
    const id = desig.designationId || desig._id;
    try {
      const nextStatus = !desig.isActive;
      await designationApi.updateStatus(id, nextStatus);
      setActionSuccess(`Designation "${desig.title}" marked as ${nextStatus ? "active" : "inactive"}.`);
      await fetchData();
    } catch (err) {
      setError(err.message || "Failed to update designation status.");
    }
  };

  // --- Deletion Dialog Action ---
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      if (deleteTarget.type === "department") {
        await departmentApi.deleteDepartment(deleteTarget.id);
        setActionSuccess(`Department "${deleteTarget.name}" deleted.`);
      } else {
        await designationApi.deleteDesignation(deleteTarget.id);
        setActionSuccess(`Designation "${deleteTarget.name}" deleted.`);
      }
      setDeleteTarget(null);
      await fetchData();
    } catch (err) {
      setError(err.message || `Failed to delete ${deleteTarget.type}.`);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-slate-200">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-slate-900">
            Departments & Roles
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage teams, reporting units, and job tiers.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === "departments" ? (
            <Button
              variant="primary"
              size="sm"
              onClick={() => handleOpenDeptModal()}
              leftIcon={<Plus className="w-3.5 h-3.5" />}
            >
              Add Department
            </Button>
          ) : (
            <Button
              variant="primary"
              size="sm"
              onClick={() => handleOpenDesigModal()}
              leftIcon={<Plus className="w-3.5 h-3.5" />}
            >
              Add Role
            </Button>
          )}
        </div>
      </div>

      {/* Global Alerts */}
      {actionSuccess && (
        <Alert type="success" message={actionSuccess} onClose={() => setActionSuccess(null)} />
      )}

      {error && (
        <Alert type="error" message={error} onClose={() => setError(null)} />
      )}

      {/* Navigation Tabs */}
      <div className="border-b border-slate-200">
        <nav className="flex space-x-6">
          <button
            onClick={() => {
              setActiveTab("departments");
              setSearchTerm("");
              setStatusFilter("ALL");
            }}
            className={`pb-3 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === "departments"
                ? "border-slate-900 text-slate-900 font-semibold"
                : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            Departments ({departments.length})
          </button>

          <button
            onClick={() => {
              setActiveTab("designations");
              setSearchTerm("");
              setStatusFilter("ALL");
            }}
            className={`pb-3 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === "designations"
                ? "border-slate-900 text-slate-900 font-semibold"
                : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            Roles & Designations ({designations.length})
          </button>
        </nav>
      </div>

      {/* Search and Filters Bar */}
      <div className="surface-card p-3 flex flex-col md:flex-row gap-2.5 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder={
              activeTab === "departments"
                ? "Search departments..."
                : "Search roles..."
            }
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full h-8 pl-8 pr-3 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900"
          />
        </div>

        <div className="flex items-center gap-2">
          {activeTab === "designations" && (
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="h-8 text-xs px-2.5 bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-slate-900"
            >
              <option value="ALL">All Departments</option>
              {departments.map((d) => (
                <option key={d.departmentId || d._id} value={d.departmentId || d._id}>
                  {d.name}
                </option>
              ))}
            </select>
          )}

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-8 text-xs px-2.5 bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-slate-900"
          >
            <option value="ALL">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>
      </div>

      {/* --- Tab 1: Departments Content --- */}
      {activeTab === "departments" && (
        <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
          {isLoading ? (
            <div className="p-6 space-y-4">
              <Skeleton className="h-6 w-1/4" />
              <div className="space-y-3 pt-2">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="flex gap-4 items-center">
                    <Skeleton className="h-10 w-10 rounded-lg shrink-0" />
                    <div className="space-y-2 flex-1">
                      <Skeleton className="h-4 w-1/3" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                    <Skeleton className="h-6 w-20" />
                    <Skeleton className="h-8 w-24" />
                  </div>
                ))}
              </div>
            </div>
          ) : filteredDepartments.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
                <Building2 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-semibold text-slate-900">No departments found</h3>
              <p className="text-sm text-slate-500 max-w-sm mx-auto">
                {searchTerm || statusFilter !== "ALL"
                  ? "Try adjusting your search criteria or status filter."
                  : "Organize your business by defining distinct operating departments."}
              </p>
              {!searchTerm && statusFilter === "ALL" && (
                <div className="pt-2">
                  <Button variant="primary" onClick={() => handleOpenDeptModal()}>
                    Create First Department
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 text-[10px] font-medium text-slate-500 uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th scope="col" className="px-4 py-3">
                      Department Name
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Description
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Parent Unit
                    </th>
                    <th scope="col" className="px-4 py-3 text-center">
                      Status
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredDepartments.map((dept) => {
                    const id = dept.departmentId || dept._id;
                    const parentName = dept.parentDepartmentId
                      ? departmentMap[dept.parentDepartmentId] || "Root Unit"
                      : "None";

                    return (
                      <tr key={id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2.5">
                            <div className="w-6 h-6 rounded bg-slate-100 text-slate-700 flex items-center justify-center shrink-0 font-bold text-[11px]">
                              {dept.name?.charAt(0)?.toUpperCase() || "D"}
                            </div>
                            <span className="font-medium text-slate-900">{dept.name}</span>
                          </div>
                        </td>

                        <td className="px-4 py-2.5 text-slate-500 max-w-xs truncate">
                          {dept.description || "No description provided"}
                        </td>

                        <td className="px-4 py-2.5 text-slate-600">
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium">
                            {parentName}
                          </span>
                        </td>

                        <td className="px-4 py-2.5 text-center">
                          {dept.isActive ? (
                            <Badge variant="success" size="sm">Active</Badge>
                          ) : (
                            <Badge variant="neutral" size="sm">Inactive</Badge>
                          )}
                        </td>

                        <td className="px-4 py-2.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleToggleDeptStatus(dept)}
                              title={dept.isActive ? "Deactivate" : "Activate"}
                              className={`p-1 rounded border text-xs transition-colors ${
                                dept.isActive
                                  ? "text-slate-600 border-slate-200 hover:bg-slate-100"
                                  : "text-emerald-700 border-emerald-200 bg-emerald-50 hover:bg-emerald-100"
                              }`}
                            >
                              {dept.isActive ? (
                                <XCircle className="w-3.5 h-3.5" />
                              ) : (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleOpenDeptModal(dept)}
                              title="Edit department"
                              className="p-1 rounded border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setDeleteTarget({
                                  type: "department",
                                  id,
                                  name: dept.name,
                                })
                              }
                              title="Delete department"
                              className="p-1 rounded border border-slate-200 text-rose-600 hover:bg-rose-50 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* --- Tab 2: Job Designations Content --- */}
      {activeTab === "designations" && (
        <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
          {isLoading ? (
            <div className="p-6 space-y-4">
              <Skeleton className="h-6 w-1/4" />
              <div className="space-y-3 pt-2">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="flex gap-4 items-center">
                    <Skeleton className="h-10 w-10 rounded-lg shrink-0" />
                    <div className="space-y-2 flex-1">
                      <Skeleton className="h-4 w-1/3" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                    <Skeleton className="h-6 w-20" />
                    <Skeleton className="h-8 w-24" />
                  </div>
                ))}
              </div>
            </div>
          ) : filteredDesignations.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
                <Briefcase className="w-6 h-6" />
              </div>
              <h3 className="text-base font-semibold text-slate-900">No designations found</h3>
              <p className="text-sm text-slate-500 max-w-sm mx-auto">
                {searchTerm || statusFilter !== "ALL" || deptFilter !== "ALL"
                  ? "Try clearing your filters or search keywords."
                  : "Establish standard job titles and hierarchical career progression levels."}
              </p>
              {!searchTerm && statusFilter === "ALL" && (
                <div className="pt-2">
                  <Button variant="primary" onClick={() => handleOpenDesigModal()}>
                    Create First Designation
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 text-[10px] font-medium text-slate-500 uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th scope="col" className="px-4 py-3">
                      Designation Title
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Department
                    </th>
                    <th scope="col" className="px-4 py-3 text-center">
                      Tier Level
                    </th>
                    <th scope="col" className="px-4 py-3 text-center">
                      Status
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredDesignations.map((desig) => {
                    const id = desig.designationId || desig._id;
                    const dId = desig.departmentId?._id || desig.departmentId;
                    const deptName =
                      desig.departmentId?.name || departmentMap[dId] || "Unassigned";

                    return (
                      <tr key={id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2.5">
                            <div className="w-6 h-6 rounded bg-slate-100 text-slate-700 flex items-center justify-center shrink-0 font-bold text-[11px]">
                              {desig.title?.charAt(0)?.toUpperCase() || "J"}
                            </div>
                            <span className="font-medium text-slate-900">{desig.title}</span>
                          </div>
                        </td>

                        <td className="px-4 py-2.5 text-slate-600">
                          {deptName}
                        </td>

                        <td className="px-4 py-2.5 text-center">
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700">
                            Level {desig.level}
                          </span>
                        </td>

                        <td className="px-4 py-2.5 text-center">
                          {desig.isActive ? (
                            <Badge variant="success" size="sm">Active</Badge>
                          ) : (
                            <Badge variant="neutral" size="sm">Inactive</Badge>
                          )}
                        </td>

                        <td className="px-4 py-2.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleToggleDesigStatus(desig)}
                              title={desig.isActive ? "Deactivate" : "Activate"}
                              className={`p-1.5 rounded-lg border text-xs font-medium transition-colors ${
                                desig.isActive
                                  ? "text-slate-600 border-slate-200 hover:bg-slate-100"
                                  : "text-emerald-700 border-emerald-200 bg-emerald-50 hover:bg-emerald-100"
                              }`}
                            >
                              {desig.isActive ? (
                                <XCircle className="w-4 h-4" />
                              ) : (
                                <CheckCircle2 className="w-4 h-4" />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleOpenDesigModal(desig)}
                              title="Edit designation"
                              className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setDeleteTarget({
                                  type: "designation",
                                  id,
                                  name: desig.title,
                                })
                              }
                              title="Delete designation"
                              className="p-1.5 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* --- Department Modal (Create / Edit) --- */}
      <Modal
        isOpen={isDeptModalOpen}
        onClose={() => setIsDeptModalOpen(false)}
        title={editingDept ? "Edit Department" : "Create New Department"}
        size="md"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setIsDeptModalOpen(false)}
              disabled={deptSubmitting}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleSaveDepartment}
              isLoading={deptSubmitting}
            >
              {editingDept ? "Save Changes" : "Create Department"}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSaveDepartment} className="space-y-4">
          {deptModalError && <Alert type="error" message={deptModalError} />}

          <Input
            label="Department Name *"
            placeholder="e.g. Engineering, Sales, Human Resources"
            value={deptForm.name}
            onChange={(e) => setDeptForm((prev) => ({ ...prev, name: e.target.value }))}
            required
          />

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Description (Optional)
            </label>
            <textarea
              rows={3}
              placeholder="Primary responsibilities or divisional scope..."
              value={deptForm.description}
              onChange={(e) =>
                setDeptForm((prev) => ({ ...prev, description: e.target.value }))
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-800"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Parent Department (Optional)
            </label>
            <select
              value={deptForm.parentDepartmentId}
              onChange={(e) =>
                setDeptForm((prev) => ({ ...prev, parentDepartmentId: e.target.value }))
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-800"
            >
              <option value="">None (Top-Level Division)</option>
              {departments
                .filter(
                  (d) =>
                    !editingDept ||
                    (d.departmentId || d._id) !== (editingDept.departmentId || editingDept._id)
                )
                .map((d) => (
                  <option key={d.departmentId || d._id} value={d.departmentId || d._id}>
                    {d.name}
                  </option>
                ))}
            </select>
          </div>
        </form>
      </Modal>

      {/* --- Designation Modal (Create / Edit) --- */}
      <Modal
        isOpen={isDesigModalOpen}
        onClose={() => setIsDesigModalOpen(false)}
        title={editingDesig ? "Edit Designation" : "Create New Designation"}
        size="md"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setIsDesigModalOpen(false)}
              disabled={desigSubmitting}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleSaveDesignation}
              isLoading={desigSubmitting}
            >
              {editingDesig ? "Save Changes" : "Create Designation"}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSaveDesignation} className="space-y-4">
          {desigModalError && <Alert type="error" message={desigModalError} />}

          <Input
            label="Designation Title *"
            placeholder="e.g. Senior Software Architect, HR Generalist"
            value={desigForm.title}
            onChange={(e) => setDesigForm((prev) => ({ ...prev, title: e.target.value }))}
            required
          />

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Assigned Department *
            </label>
            <select
              value={desigForm.departmentId}
              onChange={(e) =>
                setDesigForm((prev) => ({ ...prev, departmentId: e.target.value }))
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-800"
              required
            >
              <option value="">Select Department</option>
              {departments.map((d) => (
                <option key={d.departmentId || d._id} value={d.departmentId || d._id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Hierarchy Level (1 = Entry, 5+ = Principal / Lead) *
            </label>
            <input
              type="number"
              min={1}
              max={20}
              value={desigForm.level}
              onChange={(e) =>
                setDesigForm((prev) => ({
                  ...prev,
                  level: Math.max(1, parseInt(e.target.value, 10) || 1),
                }))
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-800"
              required
            />
          </div>
        </form>
      </Modal>

      {/* --- Confirm Deletion Dialog --- */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={`Delete ${deleteTarget?.type === "department" ? "Department" : "Designation"}`}
        message={`Are you sure you want to delete "${deleteTarget?.name}"? Any records referencing this entry may be affected.`}
        confirmText="Confirm Delete"
        confirmVariant="danger"
        isLoading={isDeleting}
      />
    </div>
  );
}
