import { useCallback, useEffect, useState } from "react";
import {
  Building2,
  Globe,
  Shield,
  Save,
  Users,
  Ban,
  CheckCircle2,
  Trash2,
} from "lucide-react";
import { useAuthStore } from "../../../stores/authStore";
import { settingsApi } from "../api/settingsApi";
import { userApi } from "../../users/api/userApi";
import { Alert } from "../../../components/common/Alert";
import { Badge } from "../../../components/common/Badge";
import { Button } from "../../../components/common/Button";
import { ConfirmDialog } from "../../../components/common/ConfirmDialog";
import { Input } from "../../../components/common/Input";

const getPayload = (response) => response?.data ?? response;
const userIdOf = (user) => user?.userId || user?._id || user?.id;

export function SettingsPage() {
  const currentUser = useAuthStore((state) => state.user);
  const updateUser = useAuthStore((state) => state.updateUser);
  const role = String(currentUser?.role || "").toLowerCase();
  const canManageUsers = ["company_owner", "hr_manager"].includes(role);
  const canDeleteUsers = role === "company_owner";
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [workspaceUsers, setWorkspaceUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userActionBusy, setUserActionBusy] = useState(false);
  const [deleteUserTarget, setDeleteUserTarget] = useState(null);

  const [companySettings, setCompanySettings] = useState({
    companyName: currentUser?.companyName || "Organization Workspace",
    currency: "PKR",
    timezone: "UTC",
    workStartTime: "09:00",
    workEndTime: "17:00",
    sessionTimeoutMins: "60",
  });

  const loadWorkspaceUsers = useCallback(async () => {
    if (!canManageUsers) return;
    setUsersLoading(true);
    try {
      const response = await userApi.getAll({ limit: 50 });
      const data = getPayload(response);
      setWorkspaceUsers(Array.isArray(data?.users) ? data.users : Array.isArray(data) ? data : []);
    } catch (requestError) {
      setError(requestError.message || "Could not load workspace users.");
    } finally {
      setUsersLoading(false);
    }
  }, [canManageUsers]);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setIsLoading(true);
      setError("");
      try {
        const response = await settingsApi.get();
        const data = getPayload(response);
        if (!mounted || !data) return;
        setCompanySettings({
          companyName: data.companyName || currentUser?.companyName || "Organization Workspace",
          currency: data.currency || "PKR",
          timezone: data.timezone || "UTC",
          workStartTime: data.workStartTime || "09:00",
          workEndTime: data.workEndTime || "17:00",
          sessionTimeoutMins: String(data.sessionTimeoutMins || 60),
        });
      } catch (requestError) {
        if (mounted) setError(requestError.message || "Could not load workspace settings.");
      } finally {
        if (mounted) setIsLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [currentUser?.companyName]);

  useEffect(() => {
    loadWorkspaceUsers();
  }, [loadWorkspaceUsers]);

  const toggleUserActive = async (user) => {
    const id = userIdOf(user);
    if (!id || !canDeleteUsers) return;
    setUserActionBusy(true);
    setError("");
    setNotice("");
    try {
      await userApi.updateStatus(id, !user.isActive);
      setNotice(`${user.email || "User"} was ${user.isActive ? "deactivated" : "activated"}.`);
      await loadWorkspaceUsers();
    } catch (requestError) {
      setError(requestError.message || "Could not update user status.");
    } finally {
      setUserActionBusy(false);
    }
  };

  const confirmDeleteUser = async () => {
    const id = userIdOf(deleteUserTarget);
    if (!id || !canDeleteUsers) return;
    setUserActionBusy(true);
    setError("");
    setNotice("");
    try {
      await userApi.remove(id);
      setNotice(`${deleteUserTarget?.email || "User"} was removed from the workspace.`);
      setDeleteUserTarget(null);
      await loadWorkspaceUsers();
    } catch (requestError) {
      setError(requestError.message || "Could not delete user.");
    } finally {
      setUserActionBusy(false);
    }
  };

  const changeUserRole = async (user, nextRole) => {
    const id = userIdOf(user);
    if (!id || !canDeleteUsers || !nextRole || nextRole === user.role) return;
    setUserActionBusy(true);
    setError("");
    setNotice("");
    try {
      await userApi.update(id, { role: nextRole });
      setNotice(`${user.email || "User"} role updated to ${nextRole.replaceAll("_", " ")}.`);
      await loadWorkspaceUsers();
    } catch (requestError) {
      setError(requestError.message || "Could not update user role.");
    } finally {
      setUserActionBusy(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await settingsApi.update({
        ...companySettings,
        sessionTimeoutMins: Number(companySettings.sessionTimeoutMins),
      });
      const data = getPayload(response);
      if (data?.companyName) {
        updateUser({ companyName: data.companyName });
      }
      setNotice("Workspace preferences saved successfully.");
      setTimeout(() => setNotice(""), 3500);
    } catch (requestError) {
      setError(requestError.message || "Could not save workspace settings.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-3 border-b border-slate-200">
        <div>
          <h1 className="text-lg font-semibold text-slate-900 tracking-tight">Settings</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Organization preferences, currency, timezone, and security.
          </p>
        </div>
      </div>

      {notice && <Alert type="success" message={notice} onClose={() => setNotice("")} />}
      {error && <Alert type="error" message={error} onClose={() => setError("")} />}

      <form onSubmit={handleSave} className="space-y-6">
        <div className="surface-card p-5 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-200">
            <Building2 className="w-4 h-4 text-slate-700" />
            <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
              Organization Info
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Company Name"
              value={companySettings.companyName}
              onChange={(e) => setCompanySettings({ ...companySettings, companyName: e.target.value })}
              required
              disabled={isLoading}
            />
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Tenant ID</label>
              <div className="px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-700 select-all">
                {currentUser?.tenantId || "tenant_default"}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <span className="text-xs text-slate-500">Database:</span>
            <Badge variant="success">Isolated</Badge>
          </div>
        </div>

        <div className="surface-card p-5 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-200">
            <Globe className="w-4 h-4 text-slate-700" />
            <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
              Localization & Hours
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Currency</label>
              <select
                value={companySettings.currency}
                onChange={(e) => setCompanySettings({ ...companySettings, currency: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-slate-900"
                disabled={isLoading}
              >
                <option value="PKR">PKR (₨ / Rs)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="CAD">CAD ($)</option>
                <option value="AUD">AUD ($)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Timezone</label>
              <select
                value={companySettings.timezone}
                onChange={(e) => setCompanySettings({ ...companySettings, timezone: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-slate-900"
                disabled={isLoading}
              >
                <option value="UTC">UTC (Coordinated Universal Time)</option>
                <option value="America/New_York">America/New York (EST/EDT)</option>
                <option value="Europe/London">Europe/London (GMT/BST)</option>
                <option value="Asia/Karachi">Asia/Karachi (PKT)</option>
                <option value="Asia/Dubai">Asia/Dubai (GST)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Standard Work Day Start"
              type="time"
              value={companySettings.workStartTime}
              onChange={(e) => setCompanySettings({ ...companySettings, workStartTime: e.target.value })}
              disabled={isLoading}
            />
            <Input
              label="Standard Work Day End"
              type="time"
              value={companySettings.workEndTime}
              onChange={(e) => setCompanySettings({ ...companySettings, workEndTime: e.target.value })}
              disabled={isLoading}
            />
          </div>
        </div>

        <div className="surface-card p-5 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-200">
            <Shield className="w-4 h-4 text-slate-700" />
            <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
              Security
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Session Inactivity Timeout</label>
              <select
                value={companySettings.sessionTimeoutMins}
                onChange={(e) => setCompanySettings({ ...companySettings, sessionTimeoutMins: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-slate-900"
                disabled={isLoading}
              >
                <option value="15">15 Minutes</option>
                <option value="30">30 Minutes</option>
                <option value="60">1 Hour (Default)</option>
                <option value="480">8 Hours</option>
              </select>
            </div>

            <div className="sm:col-span-2 rounded-md border border-teal-200 bg-teal-50 px-3 py-2 space-y-1.5">
              <p className="text-xs font-medium text-teal-900">
                Authenticator MFA is required for company owners and platform super admins.
              </p>
              <ol className="list-decimal list-inside text-[11px] text-teal-800 space-y-0.5">
                <li>Sign in with email and password.</li>
                <li>On first privileged login, scan the MFA QR code with Google Authenticator / Microsoft Authenticator / Authy.</li>
                <li>Enter the 6-digit code from the app to enable MFA, then save the one-time recovery codes.</li>
                <li>On later logins, enter the current authenticator code (or one unused recovery code).</li>
              </ol>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button type="submit" variant="primary" size="sm" isLoading={isSaving} disabled={isLoading}>
            <Save className="w-3.5 h-3.5 mr-1" />
            Save Changes
          </Button>
        </div>
      </form>

      {canManageUsers && (
        <div className="surface-card overflow-hidden">
          <div className="p-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-slate-700" />
              <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                Workspace Users
              </h2>
            </div>
            <Button size="xs" variant="secondary" onClick={loadWorkspaceUsers} disabled={usersLoading}>
              Refresh
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase tracking-wider font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  {canDeleteUsers && <th className="px-4 py-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {usersLoading ? (
                  <tr><td colSpan={canDeleteUsers ? 4 : 3} className="px-4 py-8 text-center text-slate-500">Loading users...</td></tr>
                ) : workspaceUsers.length === 0 ? (
                  <tr><td colSpan={canDeleteUsers ? 4 : 3} className="px-4 py-8 text-center text-slate-500">No workspace users found.</td></tr>
                ) : workspaceUsers.map((user) => {
                  const id = userIdOf(user);
                  const isSelf = id && [currentUser?._id, currentUser?.userId, currentUser?.id].map(String).includes(String(id));
                  const name = `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.name || "User";
                  return (
                    <tr key={id || user.email}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{name}</p>
                        <p className="text-[11px] text-slate-500">{user.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        {canDeleteUsers && !isSelf ? (
                          <select
                            value={user.role || "employee"}
                            disabled={userActionBusy}
                            onChange={(event) => changeUserRole(user, event.target.value)}
                            className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs capitalize text-slate-800 focus:outline-none focus:border-slate-900 disabled:opacity-60"
                          >
                            <option value="employee">employee</option>
                            <option value="project_manager">project manager</option>
                            <option value="hr_manager">hr manager</option>
                            <option value="company_owner">company owner</option>
                          </select>
                        ) : (
                          <span className="capitalize">{String(user.role || "").replaceAll("_", " ")}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Badge size="sm" variant={user.isActive === false ? "warning" : "success"}>
                          {user.isActive === false ? "inactive" : "active"}
                        </Badge>
                      </td>
                      {canDeleteUsers && (
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-1">
                            {!isSelf && (
                              <Button
                                size="xs"
                                variant="secondary"
                                disabled={userActionBusy}
                                onClick={() => toggleUserActive(user)}
                                leftIcon={user.isActive === false
                                  ? <CheckCircle2 className="h-3 w-3" />
                                  : <Ban className="h-3 w-3" />}
                              >
                                {user.isActive === false ? "Activate" : "Deactivate"}
                              </Button>
                            )}
                            {!isSelf && (
                              <Button
                                size="xs"
                                variant="outline"
                                disabled={userActionBusy}
                                onClick={() => setDeleteUserTarget(user)}
                                leftIcon={<Trash2 className="h-3 w-3" />}
                              >
                                Delete
                              </Button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteUserTarget)}
        onClose={() => setDeleteUserTarget(null)}
        onConfirm={confirmDeleteUser}
        isLoading={userActionBusy}
        title="Delete workspace user"
        message={`Remove ${deleteUserTarget?.email || "this user"} from the workspace? They will no longer be able to sign in.`}
        confirmText="Confirm Delete"
      />
    </div>
  );
}
