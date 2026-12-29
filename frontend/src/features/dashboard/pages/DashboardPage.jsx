import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  CheckSquare,
  FolderKanban,
  MessageSquare,
  Users,
  CreditCard,
  Briefcase,
  Building2,
  Clock,
  Plane,
  Package,
  ArrowUpRight,
} from "lucide-react";
import { useAuthStore } from "../../../stores/authStore";
import { reportApi } from "../../reports/api/reportApi";
import { Badge } from "../../../components/common/Badge";

const getPayload = (response) => response?.data ?? response;

export function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [metrics, setMetrics] = useState(null);

  // Scroll to top on mount
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    const role = (user?.role || "").toLowerCase();
    if (!["company_owner", "hr_manager", "super_admin"].includes(role)) return undefined;

    let mounted = true;
    const loadMetrics = async () => {
      try {
        const [employees, leaves, projects, finance] = await Promise.allSettled([
          reportApi.employees(),
          reportApi.leave(),
          reportApi.projects(),
          reportApi.finance(),
        ]);
        if (!mounted) return;
        setMetrics({
          employees: employees.status === "fulfilled" ? getPayload(employees.value)?.summary : null,
          leaves: leaves.status === "fulfilled" ? getPayload(leaves.value)?.summary : null,
          projects: projects.status === "fulfilled" ? getPayload(projects.value)?.summary : null,
          finance: finance.status === "fulfilled" ? getPayload(finance.value)?.summary : null,
        });
      } catch {
        // Keep dashboard usable even if reports are unavailable.
      }
    };
    loadMetrics();
    return () => {
      mounted = false;
    };
  }, [user?.role]);

  const rawRole = user?.role || "employee";
  const userRole = rawRole.toLowerCase();
  const tenantPlan = (user?.plan || "free").toLowerCase();

  const hasRole = (allowedRoles) => {
    if (!allowedRoles || allowedRoles.length === 0) return true;
    if (userRole === "company_owner" || userRole === "super_admin") return true;
    return allowedRoles.map((r) => r.toLowerCase()).includes(userRole);
  };

  const isAllowedByPlan = (planMin, itemTitle) => {
    if (!planMin) return true;
    if (userRole === "super_admin") return true;
    if (userRole === "project_manager" && itemTitle === "Projects") return true;
    const tiers = { free: 0, starter: 1, professional: 2, enterprise: 3 };
    const currentTierLevel = tiers[tenantPlan] ?? 0;
    const requiredTierLevel = tiers[planMin] ?? 0;
    return currentTierLevel >= requiredTierLevel;
  };

  const hasBillingAccess = hasRole(["company_owner", "hr_manager"]);

  // Role and plan-aware workspace shortcuts
  const allShortcuts = [
    {
      title: "Tasks",
      description: "Sprint deliverables, priorities, and personal workflow progress.",
      icon: CheckSquare,
      path: "/tasks",
      badge: "Workbench",
    },
    {
      title: "Team Chat",
      description: "Direct colleague messaging and workspace channels.",
      icon: MessageSquare,
      path: "/chats",
      badge: "Messages",
    },
    {
      title: "Attendance",
      description: "Daily check-ins, work logs, and status records.",
      icon: Clock,
      path: "/attendance",
      badge: "Time Tracking",
    },
    {
      title: "Leaves",
      description: "Time off requests, approvals, and balance records.",
      icon: Plane,
      path: "/leaves",
      badge: "Time Off",
    },
    {
      title: "Projects",
      description: "Milestones, client roadmaps, and delivery schedules.",
      icon: FolderKanban,
      path: "/projects",
      badge: "Projects",
      roles: ["company_owner", "hr_manager", "project_manager"],
      planMin: "starter",
    },
    {
      title: "Inventory",
      description: "Asset management, supplies, and stock records.",
      icon: Package,
      path: "/inventory",
      badge: "Supplies",
      roles: ["company_owner", "hr_manager", "project_manager"],
      planMin: "starter",
    },
    {
      title: "Staff Directory",
      description: "Team profiles, departmental assignments, and workforce records.",
      icon: Users,
      path: "/employees",
      badge: "Directory",
      roles: ["hr_manager", "project_manager"],
    },
    {
      title: "Departments",
      description: "Organizational units and role designations.",
      icon: Building2,
      path: "/departments",
      badge: "Organization",
      roles: ["company_owner", "hr_manager"],
    },
    {
      title: "CRM & Deals",
      description: "Client directory, deal values, and sales pipeline stages.",
      icon: Briefcase,
      path: "/crm",
      badge: "Pipeline",
      roles: ["company_owner", "hr_manager", "sales_manager"],
      planMin: "starter",
    },
    {
      title: "Plans & Billing",
      description: "Platform tier, quota limits, and Stripe invoices.",
      icon: CreditCard,
      path: "/billing",
      badge: "Billing",
      roles: ["company_owner", "hr_manager"],
    },
  ];

  const visibleShortcuts = allShortcuts
    .filter((item) => hasRole(item.roles) && isAllowedByPlan(item.planMin, item.title))
    .slice(0, 6);

  return (
    <div className="space-y-6">
      {metrics && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Employees</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">{metrics.employees?.totalEmployees ?? "—"}</p>
            <p className="mt-1 text-[11px] text-slate-500">{metrics.employees?.active ?? 0} active</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Pending leaves</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">{metrics.leaves?.pending ?? "—"}</p>
            <p className="mt-1 text-[11px] text-slate-500">{metrics.leaves?.approved ?? 0} approved</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Projects</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">{metrics.projects?.totalProjects ?? "—"}</p>
            <p className="mt-1 text-[11px] text-slate-500">{metrics.projects?.active ?? 0} active</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Net finance</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">
              {typeof metrics.finance?.netBalance === "number"
                ? metrics.finance.netBalance.toLocaleString()
                : "—"}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">{metrics.finance?.totalTransactions ?? 0} transactions</p>
          </div>
        </div>
      )}

      {/* 1. Enhanced High-Fidelity Executive Hero Banner (Human-Engineered Realistic Glass Bulb Graphic) */}
      <div className="relative rounded-2xl bg-[#FAFBFD] border border-slate-200/90 shadow-xs overflow-hidden min-h-[460px] lg:min-h-[500px] flex items-center p-7 sm:p-10 lg:p-14 select-none">
        {/* Luminous Ambient Background Glows */}
        <div className="absolute top-1/2 right-20 sm:right-32 -translate-y-1/2 w-[420px] h-[420px] rounded-full bg-gradient-to-tr from-amber-400/20 via-yellow-200/15 to-transparent blur-3xl pointer-events-none" />
        <div className="absolute bottom-6 right-8 sm:right-16 w-[340px] h-[340px] rounded-full bg-gradient-to-tr from-cyan-300/15 via-teal-200/10 to-transparent blur-3xl pointer-events-none" />

        <div className="relative z-10 w-full flex flex-col lg:flex-row lg:items-center lg:justify-between gap-10">
          {/* Left Column: Command Zone & Value Proposition */}
          <div className="space-y-4 max-w-xl">
            {/* Main Headline */}
            <div>
              <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-extrabold tracking-tight text-slate-900 leading-[1.15]">
                Everything your business needs, in one place
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-3 leading-relaxed font-normal max-w-md">
                Manage people, payroll, projects, finance, and customers from one unified dashboard.
              </p>
            </div>

            {/* Action Trigger Buttons (Permission-aware) */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate("/tasks")}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-slate-900 text-white font-medium text-xs sm:text-sm hover:bg-slate-800 shadow-md transition-all active:scale-[0.98] cursor-pointer"
              >
                <span>Tasks Workbench</span>
                <ArrowUpRight className="w-4 h-4 text-white" />
              </button>

              <button
                type="button"
                onClick={() => navigate(hasBillingAccess ? "/billing" : "/chats")}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-white text-slate-700 font-medium text-xs sm:text-sm border border-slate-200/90 hover:bg-slate-50 shadow-2xs transition-all active:scale-[0.98] cursor-pointer"
              >
                <span>{hasBillingAccess ? "Plans & Billing" : "Team Chat"}</span>
              </button>
            </div>
          </div>

          {/* Right Column: Realistic Glass Lightbulb Illustration & Floating Modular ERP Cards */}
          <div className="relative w-full lg:w-[580px] h-[400px] sm:h-[440px] flex items-center justify-center shrink-0">
            {/* Background SVG: Clean Circular Reference Orbits and Realistic Glass Lightbulb */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none"
              viewBox="0 0 580 440"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                {/* Glass Aura Gradient */}
                <radialGradient id="bulbGlassGlow" cx="50%" cy="40%" r="55%">
                  <stop offset="0%" stopColor="#FFFBEB" stopOpacity="0.9" />
                  <stop offset="45%" stopColor="#FEF3C7" stopOpacity="0.45" />
                  <stop offset="80%" stopColor="#F8FAFC" stopOpacity="0.1" />
                  <stop offset="100%" stopColor="#E2E8F0" stopOpacity="0.3" />
                </radialGradient>

                {/* Metallic Threaded Screw Base Gradient */}
                <linearGradient id="metalThread" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#94A3B8" />
                  <stop offset="25%" stopColor="#E2E8F0" />
                  <stop offset="70%" stopColor="#CBD5E1" />
                  <stop offset="100%" stopColor="#64748B" />
                </linearGradient>

                <linearGradient id="splineGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Clean Concentric Orbital Guide Rings */}
              <circle cx="290" cy="195" r="185" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="5 5" />
              <circle cx="290" cy="195" r="130" stroke="#E2E8F0" strokeWidth="1" />
              <circle cx="290" cy="195" r="80" stroke="#CBD5E1" strokeWidth="1" />

              {/* Axis Reference Lines */}
              <line x1="290" y1="20" x2="290" y2="370" stroke="#F1F5F9" strokeWidth="1" />
              <line x1="105" y1="195" x2="475" y2="195" stroke="#F1F5F9" strokeWidth="1" />

              {/* Realistic Glass Bulb Outer Contour */}
              <path
                d="M 290 68 C 332 68, 362 98, 362 144 C 362 178, 344 208, 322 232 C 314 242, 310 252, 310 262 L 270 262 C 270 252, 266 242, 258 232 C 236 208, 218 178, 218 144 C 218 98, 248 68, 290 68 Z"
                fill="url(#bulbGlassGlow)"
                stroke="#94A3B8"
                strokeWidth="1.5"
              />

              {/* Glass Specular Reflection Highlight (Realistic Curvature) */}
              <path
                d="M 238 112 C 228 134, 228 165, 240 196 C 246 211, 254 225, 263 238"
                stroke="rgba(255, 255, 255, 0.9)"
                strokeWidth="3.5"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M 322 84 C 336 94, 348 110, 353 128"
                stroke="rgba(255, 255, 255, 0.65)"
                strokeWidth="2"
                strokeLinecap="round"
                fill="none"
              />

              {/* Glass Stem Mount */}
              <path
                d="M 278 262 L 302 262 L 298 230 C 298 226, 282 226, 282 230 Z"
                fill="#E2E8F0"
                stroke="#CBD5E1"
                strokeWidth="1"
              />

              {/* Internal Filament Lead Support Wires */}
              <path
                d="M 284 230 L 284 175 L 278 158"
                stroke="#64748B"
                strokeWidth="1.4"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M 296 230 L 296 175 L 302 158"
                stroke="#64748B"
                strokeWidth="1.4"
                strokeLinecap="round"
                fill="none"
              />

              {/* Incandescent Golden Filament Radiance */}
              <circle cx="290" cy="138" r="34" fill="#FDE68A" opacity="0.32" />
              <circle cx="290" cy="138" r="18" fill="#FEF08A" opacity="0.55" />

              {/* Glowing Looped Tungsten Coil */}
              <path
                d="M 278 158 C 275 138, 268 118, 282 108 C 290 100, 290 100, 298 108 C 312 118, 305 138, 302 158"
                stroke="#D97706"
                strokeWidth="2.5"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M 278 158 C 275 138, 268 118, 282 108 C 290 100, 290 100, 298 108 C 312 118, 305 138, 302 158"
                stroke="#FEF08A"
                strokeWidth="1.2"
                strokeLinecap="round"
                fill="none"
              />

              {/* Metallic Threaded Screw Base (Ribbed collar) */}
              <rect x="270" y="262" width="40" height="7" rx="3.5" fill="url(#metalThread)" stroke="#64748B" strokeWidth="0.8" />
              <rect x="271" y="269" width="38" height="7" rx="3.5" fill="url(#metalThread)" stroke="#64748B" strokeWidth="0.8" />
              <rect x="273" y="276" width="34" height="7" rx="3.5" fill="url(#metalThread)" stroke="#64748B" strokeWidth="0.8" />
              <rect x="275" y="283" width="30" height="6" rx="3" fill="url(#metalThread)" stroke="#64748B" strokeWidth="0.8" />

              {/* Black Contact Foot Tip */}
              <path d="M 280 289 C 280 295, 300 295, 300 289 Z" fill="#1E293B" stroke="#0F172A" strokeWidth="1" />
            </svg>

            {/* Floating Card 1: Sprint & Tasks Board (Left Top) */}
            <div className="absolute left-2 sm:left-4 top-3 z-20 bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-xl shadow-lg p-3 w-48 sm:w-52 transition-transform hover:-translate-y-1 duration-150">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                <span className="text-[11px] font-bold text-slate-800">Sprint Tasks</span>
                <span className="text-slate-400 text-[10px]">•••</span>
              </div>
              <div className="space-y-1.5 text-[10px]">
                <div className="bg-slate-50 border border-slate-100 rounded-md p-1.5 flex items-center justify-between">
                  <span className="font-semibold text-slate-700 truncate">Core Auth Flow</span>
                  <span className="text-[9px] px-1 py-0.2 bg-emerald-50 text-emerald-700 rounded font-medium">Done</span>
                </div>
                <div className="bg-amber-50/60 border border-amber-200/60 rounded-md p-1.5 flex items-center justify-between">
                  <span className="font-semibold text-slate-700 truncate">Billing & Plans</span>
                  <span className="text-[9px] px-1 py-0.2 bg-amber-100 text-amber-800 rounded font-medium">Review</span>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-md p-1.5 flex items-center justify-between">
                  <span className="font-semibold text-slate-700 truncate">Sprint Kanban</span>
                  <span className="text-[9px] px-1 py-0.2 bg-indigo-50 text-indigo-700 rounded font-medium">Active</span>
                </div>
              </div>
            </div>

            {/* Floating Card 2: Workforce Capacity & Velocity (Left Bottom) */}
            <div className="absolute left-6 sm:left-12 bottom-3 z-20 bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-xl shadow-lg p-2.5 w-44 transition-transform hover:-translate-y-1 duration-150">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-800">Workforce & Velocity</span>
                <span className="text-slate-400 text-[10px]">•••</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <div className="bg-emerald-50/80 border border-emerald-100 rounded-lg p-1.5 text-center">
                  <div className="text-[10px] text-slate-500 font-medium">Capacity</div>
                  <div className="text-xs font-bold text-emerald-700 font-mono mt-0.5">100%</div>
                  <div className="h-1 bg-emerald-200 rounded-full mt-1 overflow-hidden">
                    <div className="h-full bg-emerald-500 w-full" />
                  </div>
                </div>
                <div className="bg-amber-50/80 border border-amber-100 rounded-lg p-1.5 text-center">
                  <div className="text-[10px] text-slate-500 font-medium">Velocity</div>
                  <div className="text-xs font-bold text-amber-700 font-mono mt-0.5">94%</div>
                  <div className="h-1 bg-amber-200 rounded-full mt-1 overflow-hidden">
                    <div className="h-full bg-amber-500 w-[94%]" />
                  </div>
                </div>
              </div>
            </div>

            {/* Floating Card 3: 4-Metric Mini KPI Matrix (Right Top) */}
            <div className="absolute right-2 sm:right-6 top-3 z-10 grid grid-cols-2 gap-1.5 w-44 sm:w-48">
              <div className="bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-xl shadow-sm p-2">
                <div className="text-[9px] text-slate-400 uppercase font-semibold">Active Staff</div>
                <div className="text-xs font-extrabold text-slate-900 font-mono mt-0.5">3 / 3</div>
                <div className="h-1 bg-emerald-100 rounded-full mt-1.5 overflow-hidden">
                  <div className="h-full bg-emerald-500 w-full" />
                </div>
              </div>
              <div className="bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-xl shadow-sm p-2">
                <div className="text-[9px] text-slate-400 uppercase font-semibold">Tasks Done</div>
                <div className="text-xs font-extrabold text-slate-900 font-mono mt-0.5">167</div>
                <div className="h-1 bg-blue-100 rounded-full mt-1.5 overflow-hidden">
                  <div className="h-full bg-blue-500 w-4/5" />
                </div>
              </div>
              <div className="bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-xl shadow-sm p-2">
                <div className="text-[9px] text-slate-400 uppercase font-semibold">Cloud Health</div>
                <div className="text-xs font-extrabold text-emerald-600 font-mono mt-0.5">99.9%</div>
                <div className="h-1 bg-emerald-100 rounded-full mt-1.5 overflow-hidden">
                  <div className="h-full bg-emerald-500 w-[99%]" />
                </div>
              </div>
              <div className="bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-xl shadow-sm p-2">
                <div className="text-[9px] text-slate-400 uppercase font-semibold">Departments</div>
                <div className="text-xs font-extrabold text-slate-900 font-mono mt-0.5">3 Units</div>
                <div className="h-1 bg-amber-100 rounded-full mt-1.5 overflow-hidden">
                  <div className="h-full bg-amber-500 w-3/4" />
                </div>
              </div>
            </div>

            {/* Floating Card 4: Progress & Output Spline Chart (Right Bottom) */}
            <div className="absolute right-2 sm:right-4 bottom-2 z-20 bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-xl shadow-lg p-3 w-56 sm:w-64 transition-transform hover:-translate-y-1 duration-150">
              <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-100">
                <span className="text-[11px] font-bold text-slate-800">Progress Chart</span>
                <span className="text-[9px] font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                  Weekly ▾
                </span>
              </div>

              {/* Precision Vector Spline Chart */}
              <div className="relative h-20 w-full flex items-end">
                {/* Y-axis Guides */}
                <div className="absolute left-0 top-0 bottom-3 w-6 flex flex-col justify-between text-[8px] text-slate-400 font-mono">
                  <span>120</span>
                  <span>80</span>
                  <span>40</span>
                  <span>0</span>
                </div>

                {/* SVG Curve Chart */}
                <div className="ml-6 flex-1 h-full relative">
                  <svg className="w-full h-16 overflow-visible" viewBox="0 0 200 60" fill="none">
                    {/* Horizontal faint gridlines */}
                    <line x1="0" y1="10" x2="200" y2="10" stroke="#F1F5F9" strokeWidth="1" />
                    <line x1="0" y1="30" x2="200" y2="30" stroke="#F1F5F9" strokeWidth="1" />
                    <line x1="0" y1="50" x2="200" y2="50" stroke="#F1F5F9" strokeWidth="1" />

                    {/* Area Gradient for Primary Curve */}
                    <path
                      d="M 0 40 C 30 50, 60 25, 90 35 C 120 45, 150 15, 180 20 L 200 15 L 200 60 L 0 60 Z"
                      fill="url(#splineGradient)"
                    />

                    {/* Violet Primary Wave Spline */}
                    <path
                      d="M 0 40 C 30 50, 60 25, 90 35 C 120 45, 150 15, 180 20 L 200 15"
                      stroke="#8B5CF6"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />

                    {/* Amber Secondary Spline */}
                    <path
                      d="M 0 48 C 30 38, 60 48, 90 28 C 120 18, 150 38, 180 25 L 200 30"
                      stroke="#F59E0B"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />

                    {/* Teal Accent Spline */}
                    <path
                      d="M 0 52 C 35 48, 70 54, 105 40 C 140 30, 175 35, 200 22"
                      stroke="#06B6D4"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                    />
                  </svg>

                  {/* X-axis Days */}
                  <div className="flex justify-between text-[8px] text-slate-400 font-mono mt-1 px-1">
                    <span>Mo</span>
                    <span>Tu</span>
                    <span>We</span>
                    <span>Th</span>
                    <span>Fr</span>
                    <span>Sa</span>
                    <span>Su</span>
                  </div>
                </div>
              </div>

              {/* Legend */}
              <div className="flex items-center justify-between text-[8px] text-slate-500 font-medium pt-2 mt-1 border-t border-slate-100">
                <span className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-500 inline-block" />
                  <span>Tasks</span>
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 inline-block" />
                  <span>Velocity</span>
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 inline-block" />
                  <span>Uptime</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Operations & Navigation Shortcuts (Filtered by User Role & Plan) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between pb-1 border-b border-slate-200">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Workspace Shortcuts</h2>
            <p className="text-xs text-slate-500">Quick access to authorized modules for your account.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {visibleShortcuts.map((item, idx) => {
            const Icon = item.icon;
            return (
              <Link
                key={idx}
                to={item.path}
                className="bg-white border border-slate-200 rounded-xl p-4 hover:border-slate-400 hover:shadow-xs transition-all duration-150 flex items-start gap-3.5 group"
              >
                <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 group-hover:bg-slate-900 group-hover:text-white transition-colors shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-900 group-hover:text-slate-950 truncate">
                      {item.title}
                    </h3>
                    <Badge variant="outline" size="xs" className="font-normal text-[10px]">
                      {item.badge}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
