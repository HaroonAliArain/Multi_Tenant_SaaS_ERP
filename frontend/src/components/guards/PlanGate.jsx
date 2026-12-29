import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuthStore } from "../../stores/authStore";

const TIERS = { free: 0, starter: 1, professional: 2, enterprise: 3 };

/**
 * Blocks deep-links to modules that require a higher subscription tier
 * than the tenant's current plan (same ladder as Sidebar).
 */
export function PlanGate({ planMin = "free" }) {
  const user = useAuthStore((state) => state.user);
  const location = useLocation();
  const role = String(user?.role || "").toLowerCase();
  const tenantPlan = String(user?.plan || "free").toLowerCase().split("-")[0];

  if (role === "super_admin") {
    return <Outlet />;
  }

  const current = TIERS[tenantPlan] ?? 0;
  const required = TIERS[planMin] ?? 0;

  if (current < required) {
    return (
      <Navigate
        to="/upgrade-required"
        replace
        state={{ requiredPlan: planMin, from: location.pathname }}
      />
    );
  }

  return <Outlet />;
}
