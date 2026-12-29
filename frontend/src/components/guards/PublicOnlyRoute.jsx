import { Navigate, Outlet } from "react-router-dom";
import { useAuthStore } from "../../stores/authStore";

export function PublicOnlyRoute() {
  const { isAuthenticated, user } = useAuthStore();

  if (isAuthenticated && user) {
    const isSuperAdmin = user.role === "SUPER_ADMIN" || user.role === "super_admin";
    if (isSuperAdmin) {
      return <Navigate to="/admin/dashboard" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
