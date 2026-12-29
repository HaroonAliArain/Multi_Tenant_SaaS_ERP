import { useState, useEffect, useCallback } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Building,
  Briefcase,
  Mail,
  Phone,
  MapPin,
  FileText,
  Upload,
  Download,
  Edit2,
  Trash2,
} from "lucide-react";
import { employeeApi } from "../api/employeeApi";
import { departmentApi } from "../../departments/api/departmentApi";
import { designationApi } from "../../designations/api/designationApi";
import { Button } from "../../../components/common/Button";
import { Badge } from "../../../components/common/Badge";
import { Alert } from "../../../components/common/Alert";
import { Modal } from "../../../components/common/Modal";
import { Input } from "../../../components/common/Input";
import { Skeleton } from "../../../components/common/Skeleton";
import { ConfirmDialog } from "../../../components/common/ConfirmDialog";
import { useAuthStore } from "../../../stores/authStore";
import { formatDate, formatCurrency } from "../../../utils/formatters";

export function EmployeeDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const currentUser = useAuthStore((state) => state.user);
  const role = (currentUser?.role || "").toLowerCase();
  const canManage = ["company_owner", "hr_manager", "super_admin", "admin"].includes(role);
  const isValidEmployeeId = /^[a-f\d]{24}$/i.test(id || "");
  const [employee, setEmployee] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [activeTab, setActiveTab] = useState("overview");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  const [isDocModalOpen, setIsDocModalOpen] = useState(false);
  const [docFile, setDocFile] = useState(null);
  const [docName, setDocName] = useState("");
  const [uploadLoading, setUploadLoading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [uploadSuccess, setUploadSuccess] = useState(null);

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    phone: "",
    address: "",
    departmentId: "",
    designationId: "",
    joiningDate: "",
    salary: "",
    salaryType: "monthly",
    employmentType: "full_time",
    status: "active",
    emergencyName: "",
    emergencyPhone: "",
    emergencyRelation: "",
  });

  const fetchEmployeeData = useCallback(async () => {
    if (!isValidEmployeeId) {
      setError("This employee link is invalid. Return to the directory and open the employee again.");
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const [empRes, docRes] = await Promise.allSettled([
        employeeApi.getEmployee(id),
        employeeApi.getDocuments(id),
      ]);

      if (empRes.status === "fulfilled") {
        setEmployee(empRes.value.data?.employee || empRes.value.data);
      } else {
        throw new Error(empRes.reason?.message || "Employee profile not found");
      }

      if (docRes.status === "fulfilled") {
        setDocuments(docRes.value.data?.documents || docRes.value.data || []);
      }
    } catch (err) {
      setError(err.message || "Failed to load employee dossier.");
    } finally {
      setIsLoading(false);
    }
  }, [id, isValidEmployeeId]);

  useEffect(() => {
    fetchEmployeeData();
  }, [fetchEmployeeData]);

  useEffect(() => {
    if (!canManage) return;
    (async () => {
      try {
        const [deptRes, desigRes] = await Promise.allSettled([
          departmentApi.getDepartments(),
          designationApi.getDesignations(),
        ]);
        if (deptRes.status === "fulfilled") {
          const data = deptRes.value?.data ?? deptRes.value;
          setDepartments(Array.isArray(data) ? data : data?.departments || []);
        }
        if (desigRes.status === "fulfilled") {
          const data = desigRes.value?.data ?? desigRes.value;
          setDesignations(Array.isArray(data) ? data : data?.designations || []);
        }
      } catch {
        /* optional metadata */
      }
    })();
  }, [canManage]);

  const openEdit = () => {
    if (!employee) return;
    const salaryValue =
      typeof employee.salary === "number"
        ? employee.salary
        : employee.salary?.basic ?? "";
    const joining = employee.joiningDate
      ? new Date(employee.joiningDate).toISOString().slice(0, 10)
      : "";
    setEditForm({
      phone: employee.phone || "",
      address: employee.address || "",
      departmentId: employee.departmentId?._id || employee.departmentId || "",
      designationId: employee.designationId?._id || employee.designationId || "",
      joiningDate: joining,
      salary: salaryValue === "" ? "" : String(salaryValue),
      salaryType: employee.salaryType || "monthly",
      employmentType: employee.employmentType || "full_time",
      status: employee.status || "active",
      emergencyName: employee.emergencyContact?.name || "",
      emergencyPhone: employee.emergencyContact?.phone || "",
      emergencyRelation: employee.emergencyContact?.relation || "",
    });
    setIsEditOpen(true);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    try {
      const payload = {
        phone: editForm.phone.trim() || undefined,
        address: editForm.address.trim() || undefined,
        departmentId: editForm.departmentId || undefined,
        designationId: editForm.designationId || undefined,
        salaryType: editForm.salaryType,
        employmentType: editForm.employmentType,
      };
      if (editForm.joiningDate) {
        payload.joiningDate = new Date(editForm.joiningDate).toISOString();
      }
      if (editForm.salary !== "") {
        payload.salary = Number(editForm.salary);
      }
      if (editForm.emergencyName || editForm.emergencyPhone || editForm.emergencyRelation) {
        payload.emergencyContact = {
          name: editForm.emergencyName.trim() || "Contact",
          phone: editForm.emergencyPhone.trim() || "—",
          relation: editForm.emergencyRelation.trim() || "Other",
        };
      }
      await employeeApi.updateEmployee(id, payload);
      if (editForm.status && editForm.status !== employee.status) {
        await employeeApi.updateEmployeeStatus(id, editForm.status);
      }
      setNotice("Employee profile updated.");
      setIsEditOpen(false);
      await fetchEmployeeData();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to update employee.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    setIsSaving(true);
    setError(null);
    try {
      await employeeApi.deleteEmployee(id);
      setDeleteOpen(false);
      navigate("/employees");
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to delete employee.");
      setIsSaving(false);
    }
  };

  const handleUploadDocument = async (e) => {
    e.preventDefault();
    if (!docFile) {
      setUploadError("Please select a file to upload.");
      return;
    }

    setUploadLoading(true);
    setUploadError(null);
    setUploadSuccess(null);

    const formData = new FormData();
    formData.append("document", docFile);
    if (docName) formData.append("name", docName);

    try {
      await employeeApi.uploadDocument(id, formData);
      setUploadSuccess("Document uploaded securely.");
      setDocFile(null);
      setDocName("");
      setTimeout(() => {
        setIsDocModalOpen(false);
        setUploadSuccess(null);
        fetchEmployeeData();
      }, 1200);
    } catch (err) {
      setUploadError(err.message || "Failed to upload document. Maximum size is 5MB.");
    } finally {
      setUploadLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-44 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error && !employee) {
    return (
      <div className="space-y-4">
        <Alert type="error" message={error || "Employee record could not be loaded."} />
        <Link to="/employees">
          <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="w-4 h-4" />}>
            Back to Directory
          </Button>
        </Link>
      </div>
    );
  }

  const user = employee.userId || {};
  const fullName = employee.name || `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.name || "Employee";
  const isCurrent = (user._id || user.id || employee.userId?._id || employee.userId) === (currentUser?._id || currentUser?.userId || currentUser?.id);
  const avatarPhoto = employee.profilePhoto || user.profilePhoto || (isCurrent ? currentUser?.profilePhoto : null);
  const salaryBasic =
    typeof employee.salary === "number" ? employee.salary : employee.salary?.basic || 0;
  const salaryAllowances = employee.salary?.allowances || 0;
  const salaryDeductions = employee.salary?.deductions || 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/employees"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Workforce Directory</span>
        </Link>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}
      {notice && <Alert type="success" message={notice} onClose={() => setNotice(null)} />}

      <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          {avatarPhoto ? (
            <img
              src={avatarPhoto}
              alt={fullName}
              className="w-14 h-14 rounded-lg object-cover border border-slate-200 shrink-0 shadow-2xs"
            />
          ) : (
            <div className="w-14 h-14 rounded-lg bg-slate-100 text-slate-800 border border-slate-200 flex items-center justify-center font-bold text-lg uppercase shrink-0">
              {fullName[0]}
            </div>
          )}
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">{fullName}</h2>
              <Badge variant={employee.status === "active" ? "success" : "default"} size="sm">
                {employee.status || "active"}
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 font-medium">
              <span className="font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-700">
                {employee.employeeCode || "—"}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Building className="w-3.5 h-3.5 text-slate-400" />
                {employee.departmentId?.name || employee.departmentName || "—"}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                {employee.designationId?.title || employee.designationTitle || "—"}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto flex-wrap">
          {canManage && (
            <>
              <Button size="sm" variant="outline" onClick={openEdit} leftIcon={<Edit2 className="w-3.5 h-3.5" />}>
                Edit
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setDeleteOpen(true)}
                leftIcon={<Trash2 className="w-3.5 h-3.5" />}
              >
                Delete
              </Button>
            </>
          )}
          <Button size="sm" onClick={() => setIsDocModalOpen(true)} leftIcon={<Upload className="w-3.5 h-3.5" />}>
            Upload File
          </Button>
        </div>
      </div>

      <div className="border-b border-slate-200 flex gap-6 text-xs font-semibold text-slate-500">
        {[
          { id: "overview", label: "Overview & Personal" },
          { id: "compensation", label: "Job & Compensation" },
          { id: "documents", label: `Private Documents (${documents.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`pb-3 border-b-2 transition-colors ${
              activeTab === tab.id
                ? "border-slate-900 text-slate-900"
                : "border-transparent hover:text-slate-700"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "overview" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2">
              Contact Information
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-slate-400 font-medium block mb-1">Corporate Email</span>
                <span className="text-slate-900 font-semibold flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  {employee.email || user.email || "—"}
                </span>
              </div>
              <div>
                <span className="text-slate-400 font-medium block mb-1">Phone Number</span>
                <span className="text-slate-900 font-semibold flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  {employee.phone || "—"}
                </span>
              </div>
              <div className="sm:col-span-2">
                <span className="text-slate-400 font-medium block mb-1">Physical Address</span>
                <span className="text-slate-900 font-medium flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  {employee.address || "—"}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2">
              Emergency Contact & Relations
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-slate-400 font-medium block mb-1">Contact Name</span>
                <span className="text-slate-900 font-semibold">
                  {employee.emergencyContact?.name || "—"}
                </span>
              </div>
              <div>
                <span className="text-slate-400 font-medium block mb-1">Relationship</span>
                <span className="text-slate-900 font-medium">
                  {employee.emergencyContact?.relation || "—"}
                </span>
              </div>
              <div className="sm:col-span-2">
                <span className="text-slate-400 font-medium block mb-1">Emergency Phone</span>
                <span className="text-slate-900 font-mono">
                  {employee.emergencyContact?.phone || "—"}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "compensation" && (
        <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Salary Breakdown</h3>
              <p className="text-xs text-slate-400 mt-0.5">Amounts in Pakistani Rupees (PKR)</p>
            </div>
            <span className="font-mono text-xs bg-slate-100 text-slate-700 px-2.5 py-1 rounded">
              Cycle: {employee.salaryType || "Monthly"}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <span className="text-xs text-slate-500 font-medium">Base Salary</span>
              <p className="text-xl font-bold text-slate-900 mt-1">{formatCurrency(salaryBasic)}</p>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <span className="text-xs text-slate-500 font-medium">Allowances</span>
              <p className="text-xl font-bold text-slate-900 mt-1">{formatCurrency(salaryAllowances)}</p>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <span className="text-xs text-slate-500 font-medium">Statutory Deductions</span>
              <p className="text-xl font-bold text-slate-900 mt-1">{formatCurrency(salaryDeductions)}</p>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
              Net Estimated Monthly Pay
            </span>
            <span className="text-lg font-bold text-slate-900">
              {formatCurrency(salaryBasic + salaryAllowances - salaryDeductions)}
            </span>
          </div>
        </div>
      )}

      {activeTab === "documents" && (
        <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Confidential Employee Files</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Stored securely (encrypted signed URL delivery)
              </p>
            </div>
            <Button size="sm" onClick={() => setIsDocModalOpen(true)} leftIcon={<Upload className="w-3.5 h-3.5" />}>
              Upload Document
            </Button>
          </div>

          {documents.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs">
              <FileText className="w-8 h-8 mx-auto mb-2 text-slate-300" />
              <p className="font-semibold text-slate-700">No documents on file</p>
              <p className="text-slate-400 mt-0.5">
                Upload employment contracts, national IDs, or certificates.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {documents.map((doc, idx) => (
                <div key={doc._id || doc.id || idx} className="py-3.5 flex items-center justify-between gap-4 text-xs">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded bg-slate-100 text-slate-700">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900">
                        {doc.originalName || doc.name || doc.fileName || `Document #${idx + 1}`}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Uploaded {formatDate(doc.uploadedAt || doc.createdAt)}
                      </p>
                    </div>
                  </div>

                  {(doc.downloadUrl || doc.url || doc.signedUrl) ? (
                    <a
                      href={doc.downloadUrl || doc.url || doc.signedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-200 text-slate-700 hover:bg-slate-50 font-medium transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Open / Download
                    </a>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <Modal
        isOpen={isDocModalOpen}
        onClose={() => setIsDocModalOpen(false)}
        title="Upload Private Document"
        description="Select an employment agreement or identification file (PDF, PNG, JPG ≤ 5MB)"
        size="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setIsDocModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleUploadDocument} isLoading={uploadLoading}>
              Upload
            </Button>
          </>
        }
      >
        <form onSubmit={handleUploadDocument} className="space-y-4">
          {uploadError && <Alert type="error" message={uploadError} />}
          {uploadSuccess && <Alert type="success" message={uploadSuccess} />}

          <Input
            label="Document Title"
            placeholder="e.g. Employment Contract 2026"
            value={docName}
            onChange={(e) => setDocName(e.target.value)}
          />

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
              File Attachment
            </label>
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg"
              onChange={(e) => setDocFile(e.target.files?.[0] || null)}
              className="block w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200 cursor-pointer"
            />
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="Edit Employee"
        size="lg"
      >
        <form onSubmit={handleSaveEdit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Phone"
              value={editForm.phone}
              onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
            />
            <Input
              label="Joining Date"
              type="date"
              value={editForm.joiningDate}
              onChange={(e) => setEditForm({ ...editForm, joiningDate: e.target.value })}
            />
          </div>
          <Input
            label="Address"
            value={editForm.address}
            onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
              <select
                value={editForm.departmentId}
                onChange={(e) => setEditForm({ ...editForm, departmentId: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-slate-800"
              >
                <option value="">Select...</option>
                {departments.map((d) => (
                  <option key={d._id || d.id} value={d._id || d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Designation</label>
              <select
                value={editForm.designationId}
                onChange={(e) => setEditForm({ ...editForm, designationId: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-slate-800"
              >
                <option value="">Select...</option>
                {designations.map((d) => (
                  <option key={d._id || d.id} value={d._id || d.id}>{d.title || d.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Base Salary (PKR)"
              type="number"
              min="0"
              value={editForm.salary}
              onChange={(e) => setEditForm({ ...editForm, salary: e.target.value })}
            />
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Salary Type</label>
              <select
                value={editForm.salaryType}
                onChange={(e) => setEditForm({ ...editForm, salaryType: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-slate-800"
              >
                <option value="monthly">Monthly</option>
                <option value="hourly">Hourly</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Employment</label>
              <select
                value={editForm.employmentType}
                onChange={(e) => setEditForm({ ...editForm, employmentType: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-slate-800"
              >
                <option value="full_time">Full time</option>
                <option value="part_time">Part time</option>
                <option value="contract">Contract</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
            <select
              value={editForm.status}
              onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-slate-800"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="terminated">Terminated</option>
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Emergency Name"
              value={editForm.emergencyName}
              onChange={(e) => setEditForm({ ...editForm, emergencyName: e.target.value })}
            />
            <Input
              label="Emergency Phone"
              value={editForm.emergencyPhone}
              onChange={(e) => setEditForm({ ...editForm, emergencyPhone: e.target.value })}
            />
            <Input
              label="Relation"
              value={editForm.emergencyRelation}
              onChange={(e) => setEditForm({ ...editForm, emergencyRelation: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setIsEditOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" isLoading={isSaving}>Save Changes</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        isLoading={isSaving}
        title="Delete employee"
        message={`Remove ${fullName} from the workforce directory? This cannot be undone.`}
        confirmText="Delete Employee"
      />
    </div>
  );
}
