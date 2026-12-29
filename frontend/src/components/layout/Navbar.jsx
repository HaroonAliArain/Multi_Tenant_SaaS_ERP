import { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Menu,
  LogOut,
  User,
  Shield,
  Building,
  Bell,
  Check,
  Search,
  Trash2,
} from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import { authApi } from "../../features/auth/api/authApi";
import { notificationApi } from "../../features/notifications/api/notificationApi";
import { getSocket } from "../../lib/socket";
import { formatDateTime } from "../../utils/formatters";

export function Navbar({ onMenuToggle }) {
  const { user, refreshToken, logout } = useAuthStore();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [imgError, setImgError] = useState(false);
  const dropdownRef = useRef(null);
  const notifRef = useRef(null);
  const navigate = useNavigate();

  const loadNotifications = useCallback(async () => {
    try {
      const res = await notificationApi.getNotifications();
      const data = res?.data ?? res;
      const list = Array.isArray(data) ? data : data?.notifications || [];
      setNotifications(list);
    } catch {
      // Ignore background notification fetch errors
    }
  }, []);

  useEffect(() => {
    loadNotifications();
    const socket = getSocket();
    const onNotification = (notification) => {
      if (!notification) return;
      setNotifications((prev) => {
        const id = notification._id || notification.id;
        if (id && prev.some((item) => (item._id || item.id) === id)) return prev;
        return [notification, ...prev].slice(0, 40);
      });
    };
    socket?.on("notification:new", onNotification);
    // Keep a slow REST poll as a fallback when sockets are unavailable.
    const timer = setInterval(loadNotifications, 60000);
    return () => {
      socket?.off("notification:new", onNotification);
      clearInterval(timer);
    };
  }, [loadNotifications]);

  const unreadCount = notifications.filter((n) => !n.isRead && n.status !== "read").length;

  const handleMarkAsRead = async (id, e) => {
    e.stopPropagation();
    try {
      await notificationApi.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => ((n._id || n.id) === id ? { ...n, isRead: true, status: "read" } : n))
      );
    } catch {
      setNotifications((prev) =>
        prev.map((n) => ((n._id || n.id) === id ? { ...n, isRead: true, status: "read" } : n))
      );
    }
  };

  const handleDeleteNotification = async (id, e) => {
    e.stopPropagation();
    try {
      await notificationApi.deleteNotification(id);
      setNotifications((prev) => prev.filter((n) => (n._id || n.id) !== id));
    } catch {
      // Keep list unchanged on failure
    }
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await authApi.logout(refreshToken);
    } finally {
      logout();
      navigate("/login");
    }
  };

  const companyName = user?.companyName || user?.tenantName || "Apex Global Technologies";
  const userFullName =
    user?.name ||
    (user?.firstName ? `${user.firstName} ${user.lastName || ""}`.trim() : null) ||
    user?.email?.split("@")[0] ||
    "User";

  const avatarUrl =
    user?.profilePhoto ||
    user?.avatar ||
    user?.profilePicture ||
    user?.photo ||
    "";

  useEffect(() => {
    setImgError(false);
  }, [avatarUrl]);

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between sticky top-0 z-30">
      {/* Left: Mobile Toggle & Company */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuToggle}
          className="p-1.5 -ml-1 text-slate-500 hover:text-slate-800 rounded-lg lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-slate-900 text-white flex items-center justify-center text-xs font-bold shadow-2xs">
            {companyName[0]?.toUpperCase()}
          </div>
          <span className="text-xs sm:text-sm font-semibold text-slate-900 truncate max-w-[200px] sm:max-w-[300px]">
            {companyName}
          </span>
        </div>
      </div>

      {/* Right: Notifications & Profile */}
      <div className="flex items-center gap-3">
        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotifOpen(!notifOpen)}
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors relative"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-slate-900" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-lg bg-white shadow-lg border border-slate-200 py-1 text-xs text-slate-700 z-50 overflow-hidden">
              <div className="px-3.5 py-2 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
                <span className="font-semibold text-slate-900">Notifications</span>
                {unreadCount > 0 && (
                  <span className="text-[10px] font-medium text-slate-600 bg-slate-200 px-1.5 py-0.5 rounded">
                    {unreadCount}
                  </span>
                )}
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-slate-400">
                    <p className="font-medium text-slate-600">No new alerts</p>
                  </div>
                ) : (
                  notifications.map((item) => {
                    const isUnread = !item.isRead && item.status !== "read";
                    return (
                      <div
                        key={item._id || item.id}
                        className={`p-3 transition-colors flex items-start gap-2 ${
                          isUnread ? "bg-slate-50/80 font-medium" : "hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-slate-900 truncate">
                            {item.title || "Alert"}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                            {item.message || item.content}
                          </p>
                          <span className="text-[10px] text-slate-400 block mt-1">
                            {formatDateTime(item.createdAt)}
                          </span>
                        </div>
                        <div className="flex flex-col gap-0.5 shrink-0">
                          {isUnread && (
                            <button
                              type="button"
                              onClick={(e) => handleMarkAsRead(item._id || item.id, e)}
                              title="Mark read"
                              className="p-1 text-slate-400 hover:text-slate-700"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => handleDeleteNotification(item._id || item.id, e)}
                            title="Delete"
                            className="p-1 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 transition-colors focus:outline-none"
          >
            {avatarUrl && !imgError ? (
              <img
                src={avatarUrl}
                alt={userFullName}
                onError={() => setImgError(true)}
                className="w-8 h-8 rounded-full object-cover shrink-0 border border-slate-200"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-slate-900 text-white font-semibold text-xs flex items-center justify-center uppercase shadow-2xs shrink-0">
                {userFullName.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="text-left hidden sm:block">
              <span className="text-xs font-semibold text-slate-900 block leading-tight">
                {userFullName}
              </span>
              <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wide block leading-none mt-0.5">
                {user?.role?.replace(/_/g, " ") || "Member"}
              </span>
            </div>
          </button>

          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-52 rounded-lg bg-white shadow-lg border border-slate-200 py-1 text-xs text-slate-700 z-50">
              <div className="px-3 py-2 border-b border-slate-100 flex items-center gap-2.5">
                {avatarUrl && !imgError ? (
                  <img
                    src={avatarUrl}
                    alt={userFullName}
                    onError={() => setImgError(true)}
                    className="w-7 h-7 rounded-full object-cover shrink-0 border border-slate-200"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-slate-900 text-white font-semibold text-[11px] flex items-center justify-center uppercase shrink-0">
                    {userFullName.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-slate-900 truncate">{userFullName}</p>
                  <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
                </div>
              </div>

              <div className="py-1">
                <button
                  type="button"
                  onClick={() => {
                    setDropdownOpen(false);
                    navigate("/profile");
                  }}
                  className="flex items-center gap-2 w-full px-3 py-1.5 text-slate-700 hover:bg-slate-50"
                >
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  Profile
                </button>

                {(user?.role === "company_owner" || user?.role === "ADMIN") && (
                  <button
                    type="button"
                    onClick={() => {
                      setDropdownOpen(false);
                      navigate("/billing");
                    }}
                    className="flex items-center gap-2 w-full px-3 py-1.5 text-slate-700 hover:bg-slate-50"
                  >
                    <Shield className="w-3.5 h-3.5 text-slate-400" />
                    Billing
                  </button>
                )}
              </div>

              <div className="border-t border-slate-100 py-1">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-2 w-full px-3 py-1.5 text-rose-600 hover:bg-rose-50"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
