import { useCallback, useEffect, useState, useRef } from "react";
import {
  User,
  Mail,
  Phone,
  Shield,
  Briefcase,
  Calendar,
  Lock,
  Save,
  RefreshCw,
  Camera,
  Upload,
  Trash2,
} from "lucide-react";
import { profileApi } from "../api/profileApi";
import { authApi } from "../../auth/api/authApi";
import { useAuthStore } from "../../../stores/authStore";
import { Alert } from "../../../components/common/Alert";
import { Badge } from "../../../components/common/Badge";
import { Button } from "../../../components/common/Button";
import { Input } from "../../../components/common/Input";
import { Skeleton } from "../../../components/common/Skeleton";
import { formatDate } from "../../../utils/formatters";

const getPayload = (res) => res?.data ?? res;

export function ProfilePage() {
  const currentUser = useAuthStore((state) => state.user);
  const [profile, setProfile] = useState(null);
  const [phone, setPhone] = useState("");
  const [profilePhoto, setProfilePhoto] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const fileInputRef = useRef(null);

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file (PNG, JPG, WEBP).");
      return;
    }

    setError("");
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        // High-performance canvas optimization to keep profile photo fast and responsive
        const canvas = document.createElement("canvas");
        const MAX_DIM = 256;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_DIM) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          }
        } else {
          if (height > MAX_DIM) {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);

        const optimizedDataUrl = canvas.toDataURL("image/jpeg", 0.85);
        setProfilePhoto(optimizedDataUrl);
        setNotice("Photo selected and optimized. Click 'Save Profile' to apply changes.");
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  const loadProfile = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const res = await profileApi.getMyProfile();
      const data = getPayload(res);
      setProfile(data);
      setPhone(data?.phone || "");
      setProfilePhoto(data?.profilePhoto || currentUser?.profilePhoto || "");
    } catch {
      // If user has no employee document (e.g. company owner or admin), use auth store user
      setProfile({
        employeeCode: "N/A",
        phone: currentUser?.phone || "",
        status: "active",
      });
      setPhone(currentUser?.phone || "");
      setProfilePhoto(currentUser?.profilePhoto || "");
    } finally {
      setIsLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleUpdate = async (e) => {
    if (e) e.preventDefault();
    setIsSaving(true);
    setError("");
    setNotice("");
    try {
      const payload = {};
      if (phone !== undefined) payload.phone = phone.trim();
      payload.profilePhoto = profilePhoto || "";

      await profileApi.updateMyProfile(payload);
      // Immediately update authStore user and sync across navbar/sidebar/employees
      useAuthStore.getState().updateUser({ profilePhoto: profilePhoto || "", phone: phone.trim() });
      setNotice("Personal profile details updated successfully.");
      window.dispatchEvent(new CustomEvent("profile:updated"));
      loadProfile();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to update profile.");
    } finally {
      setIsSaving(false);
    }
  };

  const displayName = currentUser?.name || `${currentUser?.firstName || ""} ${currentUser?.lastName || ""}`.trim() || currentUser?.email || "User";
  const displayRole = currentUser?.role?.replace(/_/g, " ").toUpperCase() || "EMPLOYEE";

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-3 border-b border-slate-200">
        <div>
          <h1 className="text-lg font-semibold text-slate-900 tracking-tight">Profile</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Personal details and contact info.
          </p>
        </div>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError("")} />}
      {notice && <Alert type="success" message={notice} onClose={() => setNotice("")} />}

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Left Column: Identity Summary Card */}
          <div className="surface-card p-5 flex flex-col items-center text-center space-y-3">
            <div className="relative group">
              <div
                onClick={() => fileInputRef.current?.click()}
                className="w-20 h-20 rounded-full bg-slate-900 text-white flex items-center justify-center text-2xl font-bold border-2 border-slate-200 shadow-xs overflow-hidden cursor-pointer relative"
                title="Click to choose picture from PC"
              >
                {profilePhoto ? (
                  <img
                    src={profilePhoto}
                    alt={displayName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  displayName.charAt(0).toUpperCase()
                )}
                <div className="absolute inset-0 bg-black/40 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <Camera className="w-5 h-5" />
                </div>
              </div>
            </div>

            <input
              type="file"
              ref={fileInputRef}
              onChange={handlePhotoUpload}
              accept="image/*"
              className="hidden"
            />

            <div className="flex items-center gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md transition-colors"
              >
                <Upload className="w-3 h-3 text-slate-500" />
                Change Photo
              </button>
              {profilePhoto && (
                <button
                  type="button"
                  onClick={() => {
                    setProfilePhoto("");
                    setNotice("Photo removed. Click 'Save Profile' to apply.");
                  }}
                  className="p-1 rounded text-slate-400 hover:text-rose-600 transition"
                  title="Remove photo"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div>
              <h2 className="text-base font-bold text-slate-900">{displayName}</h2>
              <p className="text-xs text-slate-500 flex items-center justify-center gap-1 mt-0.5">
                <Mail className="w-3 h-3 text-slate-400" />
                {currentUser?.email}
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5 justify-center">
              <Badge variant="info">{displayRole}</Badge>
              <Badge variant={profile?.status === "active" ? "success" : "default"}>
                {profile?.status || "Active"}
              </Badge>
            </div>

            <div className="w-full pt-4 border-t border-slate-200 text-left text-xs text-slate-600 space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-400">Employee Code:</span>
                <span className="font-mono font-medium text-slate-900">{profile?.employeeCode || "N/A"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Tenant Workspace:</span>
                <span className="font-mono font-medium text-slate-900">{currentUser?.tenantId || "Platform"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Joined Date:</span>
                <span className="font-medium text-slate-900">
                  {profile?.joiningDate ? formatDate(profile.joiningDate) : formatDate(currentUser?.createdAt)}
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: Editable Details Form */}
          <div className="md:col-span-2 space-y-6">
            <form onSubmit={handleUpdate} className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <div className="pb-3 border-b border-slate- flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                  Contact Information
                </h3>
                <span className="text-[11px] text-slate-400">Self-Service Editable</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Contact Phone"
                  placeholder="+1 (555) 012-3456"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
                <Input
                  label="Avatar / Photo URL"
                  placeholder="https://..."
                  value={profilePhoto}
                  onChange={(e) => setProfilePhoto(e.target.value)}
                />
              </div>

              <div className="pt-2 flex justify-end">
                <Button type="submit" variant="primary" size="sm" disabled={isSaving}>
                  <Save className="w-3.5 h-3.5 mr-1.5" />
                  {isSaving ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </form>

            {/* Read-only Security Box */}
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-slate-700" />
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                  Account Credentials & Authentication
                </h3>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                To update your account password or modify multi-factor authentication preferences, request a password reset or contact your tenant administrator.
              </p>
              <div className="pt-1">
                <Button
                  variant="secondary"
                  size="sm"
                  isLoading={isResettingPassword}
                  onClick={async () => {
                    const email = profile?.email || currentUser?.email;
                    if (!email) {
                      setError("No email is available on this profile.");
                      return;
                    }
                    setIsResettingPassword(true);
                    setError("");
                    setNotice("");
                    try {
                      await authApi.forgotPassword(email);
                      setNotice(`Password reset link sent to ${email}.`);
                    } catch (err) {
                      setError(err?.message || "Could not send password reset email.");
                    } finally {
                      setIsResettingPassword(false);
                    }
                  }}
                >
                  Request Password Reset Email
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
