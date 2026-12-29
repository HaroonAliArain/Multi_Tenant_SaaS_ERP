import { useState, useEffect } from "react";
import { Outlet, NavLink, useNavigate, useLocation } from "react-router-dom";
import {
  ShieldAlert,
  Building,
  CreditCard,
  FileText,
  LogOut,
  LayoutDashboard,
  Menu,
  X,
} from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import { cn } from "../../utils/cn";

const navLinks = [
  { name: "Platform Overview", href: "/admin/dashboard", icon: LayoutDashboard },
  { name: "Tenants & Companies", href: "/admin/tenants", icon: Building },
  { name: "Subscription Plans", href: "/admin/plans", icon: CreditCard },
  { name: "Audit Logs", href: "/admin/audit-logs", icon: FileText },
];

export function AdminLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate("/admin/login");
  };

  const SidebarNav = ({ onNavigate }) => (
    <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
      <p className="px-2.5 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
        Platform
      </p>
      {navLinks.map((link) => (
        <NavLink
          key={link.href}
          to={link.href}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              "flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors",
              isActive
                ? "bg-teal-50 text-teal-900 border border-teal-200"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-transparent"
            )
          }
        >
          <link.icon className="w-4 h-4 shrink-0" />
          {link.name}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-64 flex-col bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="h-16 px-4 border-b border-slate-200 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-teal-800 flex items-center justify-center text-white shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="font-bold text-slate-900 text-sm tracking-tight truncate">
              Super<span className="text-teal-800">Admin</span>
            </p>
            <p className="text-[10px] uppercase font-semibold text-slate-500">Platform Root</p>
          </div>
        </div>
        <SidebarNav />
        <div className="p-3 border-t border-slate-200">
          <div className="px-2.5 mb-2">
            <p className="text-xs font-semibold text-slate-800 truncate">{user?.name || "Super Admin"}</p>
            <p className="text-[10px] text-slate-500 truncate">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 px-3 py-2 rounded-lg transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout
          </button>
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-40">
          <button
            type="button"
            className="absolute inset-0 bg-slate-900/40"
            aria-label="Close menu"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative h-full w-72 max-w-[85vw] bg-white border-r border-slate-200 flex flex-col shadow-xl">
            <div className="h-16 px-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-teal-800 flex items-center justify-center text-white">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <span className="font-bold text-slate-900 text-sm">
                  Super<span className="text-teal-800">Admin</span>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <SidebarNav onNavigate={() => setMobileMenuOpen(false)} />
            <div className="p-3 border-t border-slate-200">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg"
              >
                <LogOut className="w-3.5 h-3.5" />
                Logout
              </button>
            </div>
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg md:hidden"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="md:hidden flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-teal-800 flex items-center justify-center text-white">
                <ShieldAlert className="w-4 h-4" />
              </div>
              <span className="font-bold text-slate-900 text-sm">
                Super<span className="text-teal-800">Admin</span>
              </span>
            </div>
            <p className="hidden md:block text-xs text-slate-500">
              Manage tenants, plans, and platform security.
            </p>
          </div>
          <div className="hidden sm:block text-right">
            <p className="text-xs font-semibold text-slate-800 truncate">{user?.name || "Super Admin"}</p>
            <p className="text-[10px] text-slate-500">{user?.email}</p>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          <div className="max-w-7xl mx-auto w-full">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
