import { useEffect, useState } from "react";
import { NavLink, Link } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Briefcase,
  CalendarCheck,
  Plane,
  CreditCard,
  FolderKanban,
  CheckSquare,
  Package,
  CircleDollarSign,
  UserPlus,
  MessagesSquare,
  Bot,
  Settings,
  Shield,
  Layers,
  User,
  ShieldAlert,
  BarChart3,
} from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import { chatApi } from "../../features/chats/api/chatApi";
import { cn } from "../../utils/cn";

export function Sidebar({ isOpen, onClose }) {
  const { user } = useAuthStore();
  const rawRole = user?.role || "employee";
  const userRole = rawRole.toLowerCase();
  const tenantPlan = (user?.plan || "free").toLowerCase();
  const [unreadChatCount, setUnreadChatCount] = useState(0);

  // Poll unread chat messages for sidebar notification badge
  useEffect(() => {
    let isMounted = true;
    const fetchUnreadChats = async () => {
      try {
        const res = await chatApi.getConversations();
        const data = res?.data ?? res;
        const convList = Array.isArray(data) ? data : data?.conversations || [];
        const unreadTotal = convList.reduce((sum, c) => sum + (Number(c.unreadCount) || 0), 0);
        if (isMounted) setUnreadChatCount(unreadTotal);
      } catch {
        // Ignore background polling failure
      }
    };

    fetchUnreadChats();
    const interval = setInterval(fetchUnreadChats, 10000);

    const handleChatsUpdated = () => {
      fetchUnreadChats();
    };
    window.addEventListener("chats:updated", handleChatsUpdated);

    return () => {
      isMounted = false;
      clearInterval(interval);
      window.removeEventListener("chats:updated", handleChatsUpdated);
    };
  }, []);

  const hasRole = (allowedRoles) => {
    if (!allowedRoles || allowedRoles.length === 0) return true;
    if (userRole === "company_owner" || userRole === "super_admin") return true;
    return allowedRoles.map((r) => r.toLowerCase()).includes(userRole);
  };

  const isAllowedByPlan = (planMin, itemName) => {
    if (!planMin) return true;
    if (userRole === "super_admin") return true;
    // Project Managers always have access to Projects
    if (userRole === "project_manager" && itemName === "Projects") return true;
    const tiers = { free: 0, starter: 1, professional: 2, enterprise: 3 };
    const currentTierLevel = tiers[tenantPlan] ?? 0;
    const requiredTierLevel = tiers[planMin] ?? 0;
    return currentTierLevel >= requiredTierLevel;
  };

  const navigationSections = [
    {
      items: [
        { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      ],
    },
    {
      title: "PEOPLE",
      items: [
        { name: "Employees", href: "/employees", icon: Users, roles: ["company_owner", "hr_manager", "project_manager"] },
        { name: "Departments", href: "/departments", icon: Layers, roles: ["company_owner", "hr_manager"] },
        { name: "Attendance", href: "/attendance", icon: CalendarCheck },
        { name: "Leaves", href: "/leaves", icon: Plane },
        { name: "Payroll", href: "/payroll", icon: CreditCard, roles: ["company_owner", "hr_manager", "employee", "project_manager"], planMin: "professional" },
      ],
    },
    {
      title: "WORK",
      items: [
        { name: "Projects", href: "/projects", icon: FolderKanban, roles: ["company_owner", "hr_manager", "project_manager"], planMin: "starter" },
        { name: "Tasks", href: "/tasks", icon: CheckSquare },
        { name: "Inventory", href: "/inventory", icon: Package, roles: ["company_owner", "hr_manager", "project_manager"], planMin: "starter" },
      ],
    },
    {
      title: "BUSINESS",
      roles: ["company_owner", "hr_manager", "sales_manager"],
      items: [
        { name: "Deals & CRM", href: "/crm", icon: Briefcase, planMin: "starter" },
        { name: "Invoices", href: "/finance", icon: CircleDollarSign, roles: ["company_owner"], planMin: "professional" },
        { name: "Recruitment", href: "/recruitment", icon: UserPlus, roles: ["company_owner", "hr_manager"], planMin: "professional" },
      ],
    },
    {
      title: "COMMUNICATION",
      items: [
        { name: "Team Chat", href: "/chats", icon: MessagesSquare },
        { name: "AI Assistant", href: "/ai", icon: Bot, planMin: "enterprise" },
      ],
    },
    {
      title: "ACCOUNT",
      items: [
        { name: "Reports", href: "/reports", icon: BarChart3, roles: ["company_owner", "hr_manager"] },
        { name: "Profile", href: "/profile", icon: User },
        { name: "Billing", href: "/billing", icon: Shield, roles: ["company_owner", "hr_manager"] },
        { name: "Settings", href: "/settings", icon: Settings, roles: ["company_owner"] },
      ],
    },
  ];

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
  const [avatarError, setAvatarError] = useState(false);

  useEffect(() => {
    setAvatarError(false);
  }, [avatarUrl]);

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Modern Professional Sidebar */}
      <aside
        className={cn(
          "fixed top-0 bottom-0 left-0 z-40 w-60 bg-white text-slate-700 flex flex-col border-r border-slate-200 transition-transform duration-150 lg:translate-x-0 lg:static lg:inset-y-0 select-none",
          isOpen ? "translate-x-0 shadow-lg" : "-translate-x-full"
        )}
      >
        {/* Brand Header */}
        <div className="flex items-center gap-2.5 px-4 h-16 border-b border-slate-200 shrink-0">
          <div className="w-7 h-7 rounded-lg bg-slate-900 flex items-center justify-center text-white font-bold">
            <ShieldAlert className="w-4 h-4" />
          </div>
          <span className="font-semibold text-slate-900 text-sm tracking-tight">
            CloudERP
          </span>
        </div>

        {/* Nav list */}
        <div className="flex-1 overflow-y-auto px-2.5 py-3.5 space-y-3.5">
          {navigationSections.map((section, idx) => {
            if (section.roles && !hasRole(section.roles)) {
              return null;
            }

            const visibleItems = section.items.filter(
              (item) => hasRole(item.roles) && isAllowedByPlan(item.planMin, item.name)
            );
            if (visibleItems.length === 0) return null;

            return (
              <div key={idx} className="space-y-0.5">
                {section.title && (
                  <h4 className="px-2.5 text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    {section.title}
                  </h4>
                )}

                {visibleItems.map((item) => (
                  <NavLink
                    key={item.href}
                    to={item.href}
                    onClick={() => {
                      if (window.innerWidth < 1024) onClose();
                    }}
                    className={({ isActive }) =>
                      cn(
                        "flex items-center gap-2.5 px-3 py-2 text-xs rounded-lg transition-colors relative",
                        isActive
                          ? "bg-slate-900 text-white font-medium"
                          : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                      )
                    }
                  >
                    <item.icon className="w-4 h-4 shrink-0" />
                    <span className="truncate flex-1">{item.name}</span>
                    {item.href === "/chats" && unreadChatCount > 0 && (
                      <span className="px-1.5 py-0.5 text-[10px] font-bold bg-amber-500 text-white rounded-full">
                        {unreadChatCount}
                      </span>
                    )}
                  </NavLink>
                ))}
              </div>
            );
          })}
        </div>

        {/* Footer Account Details */}
        <div className="p-2.5 border-t border-slate-200">
          <Link
            to="/profile"
            className="flex items-center gap-2.5 px-2 py-2 rounded-lg hover:bg-slate-50 transition-colors group"
          >
            {avatarUrl && !avatarError ? (
              <img
                src={avatarUrl}
                alt={userFullName}
                onError={() => setAvatarError(true)}
                className="w-7 h-7 rounded-full object-cover shrink-0 border border-slate-200"
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-slate-900 text-white flex items-center justify-center text-[11px] font-semibold uppercase shrink-0">
                {user?.firstName?.[0] || user?.name?.[0] || "U"}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="truncate text-xs font-semibold text-slate-900 group-hover:text-slate-950">
                {userFullName}
              </div>
              <div className="truncate text-[10px] text-slate-400 capitalize">
                {userRole.replace("_", " ")}
              </div>
            </div>
          </Link>
        </div>
      </aside>
    </>
  );
}
