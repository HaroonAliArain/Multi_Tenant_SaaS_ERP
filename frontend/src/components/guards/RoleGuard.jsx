import { Outlet, Navigate } from "react-router-dom";
import { useAuthStore } from "../../stores/authStore";

export function RoleGuard({ allowedRoles = [], fallbackPath = "/dashboard" }) {
  const { user } = useAuthStore();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Company owner and SUPER_ADMIN have universal rights
  if (user.role === "company_owner" || user.role === "SUPER_ADMIN") {
    return <Outlet />;
  }

  const hasPermission = allowedRoles.includes(user.role);

  if (!hasPermission) {
    return <Navigate to={fallbackPath} replace />;
  }

  return <Outlet />;
}
