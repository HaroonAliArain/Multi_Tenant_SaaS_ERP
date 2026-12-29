import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BriefcaseBusiness,
  CalendarDays,
  Plus,
  RefreshCw,
  Users,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  ChevronRight,
  FolderKanban,
  Trash2,
  Pencil,
} from "lucide-react";
import apiClient from "../../../api/client";
import { employeeApi } from "../../employees/api/employeeApi";
import { projectApi } from "../api/projectApi";
import { Alert } from "../../../components/common/Alert";
import { Badge } from "../../../components/common/Badge";
import { Button } from "../../../components/common/Button";
import { ConfirmDialog } from "../../../components/common/ConfirmDialog";
import { Input } from "../../../components/common/Input";
import { Modal } from "../../../components/common/Modal";
import { Skeleton } from "../../../components/common/Skeleton";
import { useAuthStore } from "../../../stores/authStore";
import { formatDate, formatCurrency } from "../../../utils/formatters";

const payload = (response) => response?.data ?? response;
const rows = (response, key) => {
  const data = payload(response);
  return Array.isArray(data) ? data : data?.[key] || [];
};
const idOf = (item) => item?._id || item?.id;
const statuses = ["planning", "active", "on_hold", "completed", "cancelled"];
const statusVariant = (status) => ({
  active: "success",
  completed: "info",
  on_hold: "warning",
  cancelled: "danger",
}[status] || "default");

const emptyProject = {
  name: "",
  description: "",
  clientId: "",
  startDate: "",
  endDate: "",
  deadline: "",
  budget: "",
  priority: "medium",
};

export function ProjectsPage() {
  const user = useAuthStore((state) => state.user);
  const rawRole = user?.role || "employee";
  const role = rawRole.toLowerCase();
  const canManage = ["company_owner", "project_manager", "admin"].includes(role);
  const canDelete = role === "company_owner";
  const managerId = user?._id || user?.userId || user?.id;

  const [projects, setProjects] = useState([]);
  const [clients, setClients] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [selectedProject, setSelectedProject] = useState(null);
  const [details, setDetails] = useState({ tasks: [], team: [], milestones: [] });
  const [form, setForm] = useState(emptyProject);
  const [teamEmployeeId, setTeamEmployeeId] = useState("");
  const [milestone, setMilestone] = useState({ title: "", dueDate: "", description: "" });
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadProjects = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const projectResponse = await projectApi.getAll();
      setProjects(rows(projectResponse, "projects"));
      if (canManage) {
        const [clientResult, employeeResult] = await Promise.allSettled([
          apiClient.get("/api/crm/customers"),
          employeeApi.getEmployees({ status: "active", limit: 100 }),
        ]);
        if (clientResult.status === "fulfilled") setClients(rows(clientResult.value, "customers"));
        if (employeeResult.status === "fulfilled") setEmployees(rows(employeeResult.value, "employees"));
      }
    } catch (requestError) {
      setError(requestError.message || "Could not load projects.");
    } finally {
      setIsLoading(false);
    }
  }, [canManage]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const projectCounts = useMemo(() => ({
    total: projects.length,
    active: projects.filter((project) => project.status === "active").length,
    completed: projects.filter((project) => project.status === "completed").length,
  }), [projects]);

  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      const matchesSearch =
        !searchQuery ||
        project.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        project.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        project.clientId?.name?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === "all" || project.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [projects, searchQuery, statusFilter]);

  const deleteProject = async () => {
    if (!deleteTarget) return;
    setIsSaving(true);
    setError("");
    try {
      await projectApi.remove(idOf(deleteTarget));
      setNotice("Project deleted.");
      setDeleteTarget(null);
      setSelectedProject(null);
      await loadProjects();
    } catch (requestError) {
      setError(requestError.message || "Could not delete project.");
    } finally {
      setIsSaving(false);
    }
  };

  const openDetails = async (project) => {
    setError("");
    setNotice("");
    setSelectedProject(project);
    setDetails({ tasks: [], team: [], milestones: [] });
    try {
      const [tasksResponse, teamResponse, milestonesResponse] = await Promise.all([
        projectApi.getTasks(idOf(project)),
        projectApi.getTeam(idOf(project)),
        projectApi.getMilestones(idOf(project)),
      ]);
      setDetails({
        tasks: rows(tasksResponse, "tasks"),
        team: rows(teamResponse, "team"),
        milestones: rows(milestonesResponse, "milestones"),
      });
    } catch (requestError) {
      setError(requestError.message || "Could not load project details.");
    }
  };

  const openEditProject = (project) => {
    setEditingProjectId(idOf(project));
    setForm({
      name: project.name || "",
      description: project.description || "",
      clientId: project.clientId?._id || project.clientId || "",
      startDate: project.startDate ? String(project.startDate).slice(0, 10) : "",
      endDate: project.endDate ? String(project.endDate).slice(0, 10) : "",
      deadline: project.deadline ? String(project.deadline).slice(0, 10) : "",
      budget: project.budget != null ? String(project.budget) : "",
      priority: project.priority || "medium",
    });
    setIsCreateOpen(true);
  };

  const createProject = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!managerId && !editingProjectId) {
      setError("Account ID missing. Project manager cannot be assigned.");
      return;
    }
    setIsSaving(true);
    try {
      const payload = {
        ...form,
        budget: Number(form.budget) || 0,
      };
      if (editingProjectId) {
        await projectApi.update(editingProjectId, payload);
        setNotice("Project updated successfully.");
        if (selectedProject && idOf(selectedProject) === editingProjectId) {
          setSelectedProject((current) => ({ ...current, ...payload }));
        }
      } else {
        await projectApi.create({
          ...payload,
          managerId,
          teamMembers: [],
          status: "planning",
          progress: 0,
        });
        setNotice("Project created successfully.");
      }
      setIsCreateOpen(false);
      setEditingProjectId(null);
      setForm(emptyProject);
      await loadProjects();
    } catch (requestError) {
      setError(requestError.message || "Could not save project.");
    } finally {
      setIsSaving(false);
    }
  };

  const changeStatus = async (project, status) => {
    setError("");
    setNotice("");
    try {
      await projectApi.updateStatus(idOf(project), status);
      setNotice("Project status updated.");
      await loadProjects();
      setSelectedProject((current) =>
        current && idOf(current) === idOf(project) ? { ...current, status } : current
      );
    } catch (requestError) {
      setError(requestError.message || "Could not update status.");
    }
  };

  const addTeamMember = async (event) => {
    event.preventDefault();
    if (!selectedProject || !teamEmployeeId) return;
    setIsSaving(true);
    setError("");
    try {
      await projectApi.addTeamMember(idOf(selectedProject), teamEmployeeId);
      const team = await projectApi.getTeam(idOf(selectedProject));
      setDetails((current) => ({ ...current, team: rows(team, "team") }));
      setTeamEmployeeId("");
      setNotice("Team member assigned.");
    } catch (requestError) {
      setError(requestError.message || "Could not add team member.");
    } finally {
      setIsSaving(false);
    }
  };

  const addMilestone = async (event) => {
    event.preventDefault();
    if (!selectedProject) return;
    setIsSaving(true);
    setError("");
    try {
      await projectApi.createMilestone(idOf(selectedProject), {
        ...milestone,
        dueDate: milestone.dueDate || undefined,
      });
      const milestones = await projectApi.getMilestones(idOf(selectedProject));
      setDetails((current) => ({ ...current, milestones: rows(milestones, "milestones") }));
      setMilestone({ title: "", dueDate: "", description: "" });
      setNotice("Milestone created.");
    } catch (requestError) {
      setError(requestError.message || "Could not add milestone.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
        <div>
          <h1 className="text-base font-semibold text-slate-900">Projects</h1>
          <p className="text-xs text-slate-500">{projectCounts.total} projects</p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={loadProjects}
            isLoading={isLoading}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Refresh
          </Button>
          {canManage && (
            <Button
              size="sm"
              onClick={() => {
                setEditingProjectId(null);
                setForm(emptyProject);
                setIsCreateOpen(true);
              }}
              leftIcon={<Plus className="w-3.5 h-3.5" />}
            >
              New Project
            </Button>
          )}
        </div>
      </div>

      {error && <Alert type="error" message={error} />}
      {notice && <Alert type="success" message={notice} onClose={() => setNotice("")} />}

      {/* Metrics Strip */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Total", value: projectCounts.total },
          { label: "Active", value: projectCounts.active },
          { label: "Completed", value: projectCounts.completed },
        ].map((item, idx) => (
          <div key={idx} className="surface-card p-3">
            <span className="text-[11px] font-medium text-slate-400 block">{item.label}</span>
            <span className="text-lg font-semibold text-slate-900 font-mono block mt-1">{item.value}</span>
          </div>
        ))}
      </div>

      {/* High-Density Data Grid Container */}
      <div className="surface-card overflow-hidden">
        {/* Search & Filter Toolbar */}
        <div className="p-3 border-b border-slate-200/80 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by project, client, or keyword..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-8 pl-8 pr-3 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900/10 transition-all"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-medium">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-8 px-2.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 font-medium focus:outline-none focus:border-slate-900 transition-colors"
            >
              <option value="all">All statuses</option>
              {statuses.map((s) => (
                <option key={s} value={s}>
                  {s.replace("_", " ")}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Data Table */}
        {isLoading ? (
          <div className="p-5 space-y-3">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-2.5">
              <FolderKanban className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-slate-800">No projects found</p>
            <p className="text-xs text-slate-400 mt-0.5">Try adjusting your search criteria or create a new project.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-left text-xs">
              <thead className="table-header">
                <tr>
                  <th className="px-3.5 py-2.5">Project</th>
                  <th className="px-3.5 py-2.5">Client</th>
                  <th className="px-3.5 py-2.5">Budget</th>
                  <th className="px-3.5 py-2.5">Target Date</th>
                  <th className="px-3.5 py-2.5">Progress</th>
                  <th className="px-3.5 py-2.5">Status</th>
                  <th className="px-3.5 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredProjects.map((project) => (
                  <tr key={idOf(project)} className="table-row">
                    <td className="px-3.5 py-2.5">
                      <p className="font-semibold text-slate-900">{project.name}</p>
                      <p className="text-[11px] text-slate-400 truncate max-w-xs mt-0.5">
                        {project.description || "No description provided"}
                      </p>
                    </td>
                    <td className="px-3.5 py-2.5 text-slate-700 font-medium">
                      {project.clientId?.name || project.clientId?.company || "General Client"}
                    </td>
                    <td className="px-3.5 py-2.5 text-slate-900 font-mono font-medium">
                      {formatCurrency(project.budget || 0)}
                    </td>
                    <td className="px-3.5 py-2.5 text-slate-500 font-mono">
                      {project.deadline ? formatDate(project.deadline) : "Not set"}
                    </td>
                    <td className="px-3.5 py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-20 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-slate-900 transition-all duration-300"
                            style={{
                              width: `${Math.min(100, Math.max(0, Number(project.progress) || 0))}%`,
                            }}
                          />
                        </div>
                        <span className="text-[11px] font-mono text-slate-600">
                          {Number(project.progress) || 0}%
                        </span>
                      </div>
                    </td>
                    <td className="px-3.5 py-2.5">
                      {canManage ? (
                        <select
                          aria-label={`Status for ${project.name}`}
                          value={project.status}
                          onChange={(e) => changeStatus(project, e.target.value)}
                          className="h-6 px-2 text-[11px] font-medium rounded-md border border-slate-200 bg-white text-slate-800 focus:outline-none"
                        >
                          {statuses.map((status) => (
                            <option key={status} value={status}>
                              {status.replace("_", " ")}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <Badge variant={statusVariant(project.status)} size="xs">
                          {project.status}
                        </Badge>
                      )}
                    </td>
                    <td className="px-3.5 py-2.5 text-right">
                      <Button
                        size="xs"
                        variant="secondary"
                        onClick={() => openDetails(project)}
                      >
                        Inspect
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Project Modal */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => {
          setIsCreateOpen(false);
          setEditingProjectId(null);
          setForm(emptyProject);
        }}
        title={editingProjectId ? "Edit Project" : "Create Project Portfolio"}
        description={editingProjectId ? "Update delivery scope, budget, and timeline." : "Initialize a new delivery scope, budget, and timeline."}
        size="lg"
      >
        <form className="space-y-3.5" onSubmit={createProject}>
          <Input
            label="Project Name"
            placeholder="e.g. Q4 Platform Infrastructure Upgrade"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={2}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900"
              placeholder="Scope, objectives, and deliverables..."
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Client Entity</label>
            <select
              required
              value={form.clientId}
              onChange={(e) => setForm({ ...form, clientId: e.target.value })}
              className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:outline-none focus:border-slate-900"
            >
              <option value="">Select a client entity...</option>
              {clients.map((client) => (
                <option key={idOf(client)} value={idOf(client)}>
                  {client.name || client.company || client.email}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Start Date"
              type="date"
              required
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
            />
            <Input
              label="End Date"
              type="date"
              required
              value={form.endDate}
              onChange={(e) => setForm({ ...form, endDate: e.target.value })}
            />
            <Input
              label="Target Deadline"
              type="date"
              required
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Approved Budget (PKR)"
              type="number"
              min="0"
              step="0.01"
              required
              placeholder="50000"
              value={form.budget}
              onChange={(e) => setForm({ ...form, budget: e.target.value })}
            />
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:outline-none focus:border-slate-900 capitalize"
              >
                {["low", "medium", "high", "critical"].map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {!managerId && (
            <Alert type="error" message="Signed-in user identity is missing." />
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="secondary" size="sm" onClick={() => setIsCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" isLoading={isSaving} disabled={!managerId}>
              {editingProjectId ? "Save Changes" : "Create Project"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Inspect Project Modal / Drawer */}
      <Modal
        isOpen={Boolean(selectedProject)}
        onClose={() => setSelectedProject(null)}
        title={selectedProject?.name || "Project Details"}
        description={selectedProject?.description}
        size="xl"
      >
        {selectedProject && (
          <div className="space-y-5">
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-lg bg-slate-50 p-3 border border-slate-200/80">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Status</p>
                <p className="mt-1 text-xs font-semibold capitalize text-slate-900">
                  {selectedProject.status?.replace("_", " ")}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3 border border-slate-200/80">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Team</p>
                <p className="mt-1 text-xs font-semibold text-slate-900">{details.team.length} members</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3 border border-slate-200/80">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Tasks</p>
                <p className="mt-1 text-xs font-semibold text-slate-900">{details.tasks.length} items</p>
              </div>
            </div>

            {/* Team Members */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" /> Assigned Team
              </h3>
              {details.team.length ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {details.team.map((member) => (
                    <div
                      key={idOf(member)}
                      className="flex items-center gap-2 p-2 rounded-lg bg-slate-50 border border-slate-200/80 text-xs"
                    >
                      <div className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-[10px]">
                        {(member.firstName?.[0] || member.name?.[0] || "U").toUpperCase()}
                      </div>
                      <span className="font-medium text-slate-900 truncate">
                        {member.name || `${member.firstName || ""} ${member.lastName || ""}`}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">No members assigned.</p>
              )}

              {canManage && (
                <form onSubmit={addTeamMember} className="mt-2.5 flex gap-2">
                  <select
                    required
                    value={teamEmployeeId}
                    onChange={(e) => setTeamEmployeeId(e.target.value)}
                    className="flex-1 h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800 focus:outline-none"
                  >
                    <option value="">Assign employee to project...</option>
                    {employees.map((emp) => (
                      <option key={idOf(emp)} value={idOf(emp)}>
                        {emp.name || `${emp.userId?.firstName || emp.firstName || ""} ${emp.userId?.lastName || emp.lastName || ""}`.trim() || emp.email || "Employee"}
                        {emp.employeeCode ? ` (${emp.employeeCode})` : ""}
                      </option>
                    ))}
                  </select>
                  <Button type="submit" size="xs" isLoading={isSaving}>
                    Assign
                  </Button>
                </form>
              )}
            </div>

            {/* Milestones */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                <CalendarDays className="w-3.5 h-3.5" /> Milestones & Targets
              </h3>
              {details.milestones.length ? (
                <div className="space-y-1.5">
                  {details.milestones.map((item) => (
                    <div
                      key={idOf(item)}
                      className="p-2.5 rounded-lg border border-slate-200/80 bg-white flex items-center justify-between text-xs"
                    >
                      <div>
                        <p className="font-medium text-slate-900">{item.title}</p>
                        {item.description && (
                          <p className="text-[11px] text-slate-400 mt-0.5">{item.description}</p>
                        )}
                      </div>
                      <span className="font-mono text-slate-500 text-[11px]">
                        {item.dueDate ? formatDate(item.dueDate) : "No due date"}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">No milestones recorded.</p>
              )}

              {canManage && (
                <form onSubmit={addMilestone} className="mt-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <Input
                    required
                    placeholder="Milestone title..."
                    value={milestone.title}
                    onChange={(e) => setMilestone({ ...milestone, title: e.target.value })}
                  />
                  <Input
                    type="date"
                    value={milestone.dueDate}
                    onChange={(e) => setMilestone({ ...milestone, dueDate: e.target.value })}
                  />
                  <Button type="submit" size="xs" isLoading={isSaving} className="self-end h-9">
                    Add Milestone
                  </Button>
                </form>
              )}
            </div>

            {(canManage || canDelete) && (
              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                {canManage && (
                  <Button
                    size="sm"
                    variant="secondary"
                    leftIcon={<Pencil className="h-3.5 w-3.5" />}
                    onClick={() => openEditProject(selectedProject)}
                  >
                    Edit project
                  </Button>
                )}
                {canDelete && (
                  <Button
                    size="sm"
                    variant="outline"
                    leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                    onClick={() => setDeleteTarget(selectedProject)}
                  >
                    Delete project
                  </Button>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={deleteProject}
        isLoading={isSaving}
        title="Delete project"
        message={`Delete ${deleteTarget?.name || "this project"}? This cannot be undone.`}
        confirmText="Confirm Delete"
      />
    </div>
  );
}
