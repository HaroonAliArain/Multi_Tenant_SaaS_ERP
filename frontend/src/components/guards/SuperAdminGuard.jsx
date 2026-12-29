import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuthStore } from "../../stores/authStore";

export function SuperAdminGuard() {
  const { isAuthenticated, user } = useAuthStore();
  const location = useLocation();

  const isSuperAdmin = user?.role === "SUPER_ADMIN" || user?.role === "super_admin";

  if (!isAuthenticated || !user || !isSuperAdmin) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}
