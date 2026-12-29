import { useState, useRef, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { Navbar } from "./Navbar";
import { ErrorBoundary } from "../common/ErrorBoundary";
import { useAuthStore } from "../../stores/authStore";
import { authApi } from "../../features/auth/api/authApi";
import { profileApi } from "../../features/profile/api/profileApi";
import { disconnectSocket, getSocket } from "../../lib/socket";

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const mainRef = useRef(null);
  const { user, accessToken, isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTo(0, 0);
    }
    window.scrollTo(0, 0);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!isAuthenticated || !accessToken) {
      disconnectSocket();
      return undefined;
    }
    getSocket();
    return () => disconnectSocket();
  }, [accessToken, isAuthenticated]);

  useEffect(() => {
    let isMounted = true;

    const syncUserProfile = async () => {
      try {
        const res = await authApi.getMe();
        const data = res?.data?.data || res?.data;
        if (data && isMounted) {
          const serverPlan = String(data.plan || "free").toLowerCase().split("-")[0];
          useAuthStore.getState().updateUser({
            firstName: data.firstName || user?.firstName,
            lastName: data.lastName || user?.lastName,
            email: data.email || user?.email,
            role: data.role || user?.role,
            profilePhoto: data.profilePhoto || user?.profilePhoto || "",
            companyName: data.companyName || user?.companyName,
            // Always prefer server plan so admin/Stripe changes refresh the sidebar.
            plan: serverPlan,
          });
        }
      } catch {
        // Fallback to employee profile if auth/me encounters an issue
        try {
          const empRes = await profileApi.getMyProfile();
          const empData = empRes?.data?.data || empRes?.data;
          if (empData && isMounted) {
            useAuthStore.getState().updateUser({
              profilePhoto: empData.profilePhoto || user?.profilePhoto || "",
            });
          }
        } catch {
          // Ignore background sync errors
        }
      }
    };

    syncUserProfile();

    const handleProfileUpdate = () => {
      syncUserProfile();
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        syncUserProfile();
      }
    };

    // Poll so admin plan changes appear without a full re-login.
    const intervalId = window.setInterval(syncUserProfile, 60_000);

    window.addEventListener("profile:updated", handleProfileUpdate);
    window.addEventListener("focus", syncUserProfile);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
      window.removeEventListener("profile:updated", handleProfileUpdate);
      window.removeEventListener("focus", syncUserProfile);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar Navigation */}
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Navbar onMenuToggle={() => setSidebarOpen(true)} />

        <main ref={mainRef} className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto animate-fade-in">
            <ErrorBoundary>
              <Outlet />
            </ErrorBoundary>
          </div>
        </main>
      </div>
    </div>
  );
}
