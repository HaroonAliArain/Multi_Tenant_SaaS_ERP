import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuthStore } from "../../stores/authStore";

export function ProtectedRoute() {
  const { isAuthenticated, user } = useAuthStore();
  const location = useLocation();

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const isSuperAdmin = user.role === "SUPER_ADMIN" || user.role === "super_admin";

  // If user is a super admin, they should use the /admin portal, never the tenant dashboard
  if (isSuperAdmin && !location.pathname.startsWith("/admin")) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  // If normal tenant user tries to access /admin routes directly
  if (!isSuperAdmin && location.pathname.startsWith("/admin")) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
