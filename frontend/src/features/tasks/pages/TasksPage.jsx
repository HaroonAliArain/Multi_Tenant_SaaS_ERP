import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Clock3,
  MessageSquare,
  Plus,
  RefreshCw,
  CheckCircle2,
  Calendar,
  Layers,
  ChevronRight,
  User,
  Send,
  Timer,
  CheckSquare,
  Trash2,
  Pencil,
} from "lucide-react";
import { employeeApi } from "../../employees/api/employeeApi";
import { projectApi } from "../../projects/api/projectApi";
import { taskApi } from "../api/taskApi";
import { Alert } from "../../../components/common/Alert";
import { Badge } from "../../../components/common/Badge";
import { Button } from "../../../components/common/Button";
import { ConfirmDialog } from "../../../components/common/ConfirmDialog";
import { Input } from "../../../components/common/Input";
import { Modal } from "../../../components/common/Modal";
import { Skeleton } from "../../../components/common/Skeleton";
import { useAuthStore } from "../../../stores/authStore";
import { formatDate } from "../../../utils/formatters";

const payload = (response) => response?.data ?? response;
const rows = (response, key) => {
  const data = payload(response);
  return Array.isArray(data) ? data : data?.[key] || [];
};
const idOf = (item) => item?._id || item?.id;

const columns = [
  { id: "todo", label: "To Do", dotColor: "bg-slate-400" },
  { id: "in_progress", label: "In Progress", dotColor: "bg-blue-500" },
  { id: "review", label: "Review", dotColor: "bg-amber-500" },
  { id: "done", label: "Done", dotColor: "bg-emerald-500" },
];

const getEmployeeId = (employee) => employee?.employeeId || employee?._id || employee?.id;
const initialTask = {
  title: "",
  description: "",
  projectId: "",
  assigneeId: "",
  priority: "medium",
  dueDate: "",
  estimatedHours: "",
};

export function TasksPage() {
  const user = useAuthStore((state) => state.user);
  const rawRole = user?.role || "employee";
  const role = rawRole.toLowerCase();
  const canManage = ["company_owner", "project_manager", "admin"].includes(role);

  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [employeeId, setEmployeeId] = useState("");
  const [selectedTask, setSelectedTask] = useState(null);
  const [timeLogs, setTimeLogs] = useState([]);
  const [form, setForm] = useState(initialTask);
  const [comment, setComment] = useState("");
  const [timeForm, setTimeForm] = useState({
    hours: "",
    date: new Date().toISOString().slice(0, 10),
    description: "",
  });
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadTasks = useCallback(async () => {
    if (!canManage && !employeeId) {
      setTasks([]);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError("");
    try {
      const params = !canManage && employeeId ? { assigneeId: employeeId } : {};
      const response = await taskApi.getAll(params);
      setTasks(rows(response, "tasks"));
    } catch (requestError) {
      setError(requestError.message || "Could not load tasks.");
    } finally {
      setIsLoading(false);
    }
  }, [canManage, employeeId]);

  const loadSupportingData = useCallback(async () => {
    const profileResult = await employeeApi.getMyProfile().then(
      (value) => ({ status: "fulfilled", value }),
      (reason) => ({ status: "rejected", reason })
    );
    if (profileResult.status === "fulfilled") {
      const profile = payload(profileResult.value);
      setEmployeeId(getEmployeeId(profile) || "");
    } else if (!canManage) {
      setError(profileResult.reason?.message || "Employee profile required to view assigned tasks.");
    }

    if (canManage) {
      const [projectResult, employeeResult] = await Promise.allSettled([
        projectApi.getAll(),
        employeeApi.getEmployees({ status: "active", limit: 100 }),
      ]);
      if (projectResult.status === "fulfilled") setProjects(rows(projectResult.value, "projects"));
      if (employeeResult.status === "fulfilled") setEmployees(rows(employeeResult.value, "employees"));
    }
  }, [canManage]);

  useEffect(() => {
    loadSupportingData();
  }, [loadSupportingData]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const taskCounts = useMemo(
    () =>
      columns.map((col) => ({
        ...col,
        tasks: tasks.filter((task) => task.status === col.id),
      })),
    [tasks]
  );

  const changeStatus = async (task, status) => {
    setError("");
    setNotice("");
    try {
      await taskApi.updateStatus(idOf(task), status);
      setNotice("Task moved.");
      await loadTasks();
      setSelectedTask((current) =>
        current && idOf(current) === idOf(task) ? { ...current, status } : current
      );
    } catch (requestError) {
      setError(requestError.message || "Could not update task status.");
    }
  };

  const deleteTask = async () => {
    if (!deleteTarget) return;
    setIsSaving(true);
    setError("");
    setNotice("");
    try {
      await taskApi.remove(idOf(deleteTarget));
      if (selectedTask && idOf(selectedTask) === idOf(deleteTarget)) {
        setSelectedTask(null);
      }
      setDeleteTarget(null);
      setNotice("Task deleted.");
      await loadTasks();
    } catch (requestError) {
      setError(requestError.message || "Could not delete task.");
    } finally {
      setIsSaving(false);
    }
  };

  const openEditTask = (task) => {
    setEditingTaskId(idOf(task));
    setForm({
      title: task.title || "",
      description: task.description || "",
      projectId: task.projectId?._id || task.projectId || "",
      assigneeId: task.assigneeId?._id || task.assigneeId || "",
      priority: task.priority || "medium",
      dueDate: task.dueDate ? String(task.dueDate).slice(0, 10) : "",
      estimatedHours: task.estimatedHours != null ? String(task.estimatedHours) : "",
    });
    setIsCreateOpen(true);
  };

  const createTask = async (event) => {
    event.preventDefault();
    if (!employeeId && !editingTaskId) {
      setError("An employee profile is required to assign a task reporter.");
      return;
    }
    setError("");
    setNotice("");
    setIsSaving(true);
    try {
      const payload = {
        ...form,
        estimatedHours: Number(form.estimatedHours || 0),
        dueDate: form.dueDate || undefined,
      };
      if (editingTaskId) {
        await taskApi.update(editingTaskId, payload);
        setNotice("Task updated.");
        if (selectedTask && idOf(selectedTask) === editingTaskId) {
          setSelectedTask((current) => ({ ...current, ...payload }));
        }
      } else {
        await taskApi.create({
          ...payload,
          reporterId: employeeId,
        });
        setNotice("Task created.");
      }
      setIsCreateOpen(false);
      setEditingTaskId(null);
      setForm(initialTask);
      await loadTasks();
    } catch (requestError) {
      setError(requestError.message || "Could not save task.");
    } finally {
      setIsSaving(false);
    }
  };

  const openTask = async (task) => {
    setSelectedTask(task);
    setError("");
    try {
      const response = await taskApi.getTimeLogs(idOf(task));
      const data = payload(response);
      setTimeLogs(data?.timeLogs || []);
    } catch (requestError) {
      setTimeLogs([]);
    }
  };

  const addComment = async (event) => {
    event.preventDefault();
    if (!selectedTask || !comment.trim()) return;
    setIsSaving(true);
    setError("");
    try {
      await taskApi.addComment(idOf(selectedTask), comment.trim());
      const response = await taskApi.getById(idOf(selectedTask));
      const updated = payload(response)?.task || payload(response);
      setSelectedTask(updated);
      setTasks((current) => current.map((task) => (idOf(task) === idOf(updated) ? updated : task)));
      setComment("");
      setNotice("Comment added.");
    } catch (requestError) {
      setError(requestError.message || "Could not add comment.");
    } finally {
      setIsSaving(false);
    }
  };

  const logTime = async (event) => {
    event.preventDefault();
    if (!selectedTask) return;
    setIsSaving(true);
    setError("");
    try {
      const response = await taskApi.logTime(idOf(selectedTask), {
        hours: Number(timeForm.hours),
        date: timeForm.date,
        description: timeForm.description,
      });
      const updated = payload(response)?.task || payload(response);
      if (updated?.timeLogs) {
        setSelectedTask(updated);
        setTimeLogs(updated.timeLogs);
      } else {
        await openTask(selectedTask);
      }
      setTasks((current) => current.map((task) => (idOf(task) === idOf(selectedTask) ? updated : task)));
      setTimeForm({ hours: "", date: new Date().toISOString().slice(0, 10), description: "" });
      setNotice("Time logged.");
    } catch (requestError) {
      setError(requestError.message || "Could not record time.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
        <div>
          <h1 className="text-base font-semibold text-slate-900">Tasks</h1>
          <p className="text-xs text-slate-500">{tasks.length} tasks recorded</p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={loadTasks}
            isLoading={isLoading}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Refresh
          </Button>
          {canManage && (
            <Button
              size="sm"
              onClick={() => {
                setEditingTaskId(null);
                setForm(initialTask);
                setIsCreateOpen(true);
              }}
              leftIcon={<Plus className="w-3.5 h-3.5" />}
            >
              New Task
            </Button>
          )}
        </div>
      </div>

      {error && <Alert type="error" message={error} />}
      {notice && <Alert type="success" message={notice} onClose={() => setNotice("")} />}

      {/* Kanban Board */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="space-y-3 p-3 rounded-lg bg-slate-100/70 border border-slate-200">
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 items-start">
          {taskCounts.map((col) => (
            <div
              key={col.id}
              className="rounded-lg bg-slate-100/60 border border-slate-200/80 p-2 flex flex-col min-h-[460px]"
            >
              {/* Column Header without colored dots */}
              <div className="flex items-center justify-between px-2 py-1 mb-2">
                <span className="text-xs font-semibold text-slate-700">{col.label}</span>
                <span className="text-[11px] font-mono text-slate-400">
                  {col.tasks.length}
                </span>
              </div>

              {/* Column Cards */}
              <div className="space-y-2 flex-1">
                {col.tasks.length === 0 ? (
                  <div className="p-6 text-center border-2 border-dashed border-slate-200/70 rounded-lg">
                    <p className="text-[11px] text-slate-400 font-medium">No tasks in this stage</p>
                  </div>
                ) : (
                  col.tasks.map((task) => (
                    <div
                      key={idOf(task)}
                      onClick={() => openTask(task)}
                      className="bg-white rounded-lg p-3 border border-slate-200/90 shadow-sm hover:border-slate-300 hover:shadow-md transition-all cursor-pointer group select-none"
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[10px] font-mono font-semibold text-slate-400 uppercase tracking-wider">
                          ERP-{task._id ? task._id.slice(-4) : "TASK"}
                        </span>
                        <Badge
                          variant={
                            task.priority === "critical" || task.priority === "high"
                              ? "danger"
                              : task.priority === "medium"
                              ? "warning"
                              : "default"
                          }
                          size="xs"
                        >
                          {task.priority || "medium"}
                        </Badge>
                      </div>

                      <h4 className="text-xs font-semibold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-2">
                        {task.title}
                      </h4>

                      {task.description && (
                        <p className="text-[11px] text-slate-500 line-clamp-2 mt-1 leading-normal">
                          {task.description}
                        </p>
                      )}

                      {/* Card Footer */}
                      <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                        <span className="font-mono flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          {task.dueDate ? formatDate(task.dueDate) : "No deadline"}
                        </span>

                        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                          <select
                            value={task.status}
                            onChange={(e) => changeStatus(task, e.target.value)}
                            className="h-5 px-1.5 text-[10px] rounded border border-slate-200 bg-slate-50 text-slate-700 font-medium focus:outline-none"
                          >
                            {columns.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Task Modal */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => {
          setIsCreateOpen(false);
          setEditingTaskId(null);
          setForm(initialTask);
        }}
        title={editingTaskId ? "Edit Task" : "Create New Task"}
        description={editingTaskId ? "Update task details on the sprint board." : "Add a task to the project sprint board."}
        size="md"
      >
        <form className="space-y-3.5" onSubmit={createTask}>
          <Input
            label="Task Title"
            placeholder="e.g. Implement multi-tenant audit logs"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900"
              placeholder="Detailed acceptance criteria..."
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Project</label>
              <select
                required
                value={form.projectId}
                onChange={(e) => setForm({ ...form, projectId: e.target.value })}
                className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:outline-none focus:border-slate-900"
              >
                <option value="">Select project...</option>
                {projects.map((project) => (
                  <option key={idOf(project)} value={idOf(project)}>
                    {project.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Assignee</label>
              <select
                required
                value={form.assigneeId}
                onChange={(e) => setForm({ ...form, assigneeId: e.target.value })}
                className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:outline-none focus:border-slate-900"
              >
                <option value="">Select assignee...</option>
                {employees.map((employee) => (
                  <option key={idOf(employee)} value={idOf(employee)}>
                    {employee.name || `${employee.userId?.firstName || employee.firstName || ""} ${employee.userId?.lastName || employee.lastName || ""}`.trim() || employee.email || "Employee"}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
            <Input
              label="Target Due Date"
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
            />
            <Input
              label="Est. Hours"
              type="number"
              min="0"
              step="0.5"
              placeholder="8"
              value={form.estimatedHours}
              onChange={(e) => setForm({ ...form, estimatedHours: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="secondary" size="sm" onClick={() => setIsCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" isLoading={isSaving} disabled={!editingTaskId && !employeeId}>
              {editingTaskId ? "Save Changes" : "Create Task"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Task Details Drawer / Modal */}
      <Modal
        isOpen={Boolean(selectedTask)}
        onClose={() => setSelectedTask(null)}
        title={selectedTask?.title || "Task Inspection"}
        size="lg"
      >
        {selectedTask && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <span className="text-xs text-slate-500 font-medium">Stage:</span>
              <select
                value={selectedTask.status}
                onChange={(e) => changeStatus(selectedTask, e.target.value)}
                className="h-7 px-2 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-800"
              >
                {columns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>

              <Badge
                variant={
                  selectedTask.priority === "critical" || selectedTask.priority === "high"
                    ? "danger"
                    : "warning"
                }
                size="xs"
              >
                {selectedTask.priority || "medium"} priority
              </Badge>

              {canManage && (
                <div className="ml-auto flex items-center gap-1">
                  <Button
                    size="xs"
                    variant="secondary"
                    onClick={() => openEditTask(selectedTask)}
                    leftIcon={<Pencil className="h-3 w-3" />}
                  >
                    Edit
                  </Button>
                  <Button
                    size="xs"
                    variant="outline"
                    onClick={() => setDeleteTarget(selectedTask)}
                    leftIcon={<Trash2 className="h-3 w-3" />}
                  >
                    Delete
                  </Button>
                </div>
              )}
            </div>

            {selectedTask.description && (
              <div>
                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Description
                </h4>
                <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-200/80 leading-relaxed">
                  {selectedTask.description}
                </p>
              </div>
            )}

            {/* Time Tracking Section */}
            <div className="pt-2 border-t border-slate-100">
              <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                <Timer className="w-3.5 h-3.5" /> Time Tracking
              </h4>
              <form onSubmit={logTime} className="flex gap-2 mb-3">
                <Input
                  type="number"
                  step="0.25"
                  min="0.25"
                  placeholder="Hours (e.g. 2.5)"
                  required
                  value={timeForm.hours}
                  onChange={(e) => setTimeForm({ ...timeForm, hours: e.target.value })}
                  className="max-w-[140px]"
                />
                <Input
                  placeholder="Work summary..."
                  value={timeForm.description}
                  onChange={(e) => setTimeForm({ ...timeForm, description: e.target.value })}
                  className="flex-1"
                />
                <Button type="submit" size="xs" isLoading={isSaving} className="self-end h-9">
                  Log Time
                </Button>
              </form>

              {timeLogs.length > 0 && (
                <div className="space-y-1 max-h-32 overflow-y-auto">
                  {timeLogs.map((log, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between text-xs p-2 rounded bg-slate-50 border border-slate-100 font-mono"
                    >
                      <span className="text-slate-700">{log.description || "Task execution"}</span>
                      <span className="font-semibold text-slate-900">{log.hours}h ({formatDate(log.date)})</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Comments Feed */}
            <div className="pt-2 border-t border-slate-100">
              <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5" /> Discussion & Activity
              </h4>
              <div className="space-y-2 max-h-36 overflow-y-auto mb-3">
                {selectedTask.comments?.length ? (
                  selectedTask.comments.map((c, idx) => (
                    <div key={idx} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                      <p className="text-slate-800 leading-relaxed">{c.comment || c.text || c}</p>
                      <span className="text-[10px] text-slate-400 font-mono mt-1 block">
                        {c.createdAt ? formatDate(c.createdAt) : "Recently"}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-400">No discussion notes yet.</p>
                )}
              </div>

              <form onSubmit={addComment} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Write a comment or update..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="flex-1 h-9 px-3 text-xs rounded-lg border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                />
                <Button type="submit" size="xs" isLoading={isSaving} className="h-9 px-3" leftIcon={<Send className="w-3 h-3" />}>
                  Post
                </Button>
              </form>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={deleteTask}
        isLoading={isSaving}
        title="Delete task"
        message={`Delete "${deleteTarget?.title || "this task"}"? This cannot be undone.`}
        confirmText="Confirm Delete"
      />
    </div>
  );
}
