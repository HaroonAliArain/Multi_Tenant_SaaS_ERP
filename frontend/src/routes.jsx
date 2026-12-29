import { Routes, Route, Navigate } from "react-router-dom";

// Layouts
import { AuthLayout } from "./components/layout/AuthLayout";
import { AppLayout } from "./components/layout/AppLayout";
import { AdminLayout } from "./components/layout/AdminLayout";

// Guards
import { ProtectedRoute } from "./components/guards/ProtectedRoute";
import { PublicOnlyRoute } from "./components/guards/PublicOnlyRoute";
import { SuperAdminGuard } from "./components/guards/SuperAdminGuard";
import { PlanGate } from "./components/guards/PlanGate";

// Auth & Onboarding Pages
import { LoginPage } from "./features/auth/pages/LoginPage";
import { RegisterTenantPage } from "./features/auth/pages/RegisterTenantPage";
import { ForgotPasswordPage } from "./features/auth/pages/ForgotPasswordPage";
import { ResetPasswordPage } from "./features/auth/pages/ResetPasswordPage";
import { AcceptInvitePage } from "./features/auth/pages/AcceptInvitePage";

// Platform Super Admin Pages
import { AdminLoginPage } from "./features/admin/pages/AdminLoginPage";
import { AdminDashboardPage } from "./features/admin/pages/AdminDashboardPage";
import { AdminTenantsPage } from "./features/admin/pages/AdminTenantsPage";
import { AdminPlansPage } from "./features/admin/pages/AdminPlansPage";
import { AdminAuditLogsPage } from "./features/admin/pages/AdminAuditLogsPage";

// Dashboard & Workforce Pages
import { DashboardPage } from "./features/dashboard/pages/DashboardPage";
import { EmployeesPage } from "./features/employees/pages/EmployeesPage";
import { EmployeeDetailPage } from "./features/employees/pages/EmployeeDetailPage";
import { AttendancePage } from "./features/attendance/pages/AttendancePage";
import { LeavesPage } from "./features/leaves/pages/LeavesPage";
import { PayrollPage } from "./features/payroll/pages/PayrollPage";
import { DepartmentsPage } from "./features/departments/pages/DepartmentsPage";

// Operations & Projects
import { ProjectsPage } from "./features/projects/pages/ProjectsPage";
import { TasksPage } from "./features/tasks/pages/TasksPage";
import { InventoryPage } from "./features/inventory/pages/InventoryPage";

// Revenue, CRM & ATS
import { FinancePage } from "./features/finance/pages/FinancePage";
import { CrmPage } from "./features/crm/pages/CrmPage";
import { RecruitmentPage } from "./features/recruitment/pages/RecruitmentPage";

// Collaboration, AI & Workspace
import { ChatPage } from "./features/chats/pages/ChatPage";
import { AiAssistantPage } from "./features/ai/pages/AiAssistantPage";
import { BillingPage } from "./features/billing/pages/BillingPage";
import { UpgradeRequiredPage } from "./features/billing/pages/UpgradeRequiredPage";
import { ProfilePage } from "./features/profile/pages/ProfilePage";
import { SettingsPage } from "./features/settings/pages/SettingsPage";
import { ReportsPage } from "./features/reports/pages/ReportsPage";

// Public & Fallback Pages
import { TermsPage } from "./pages/TermsPage";
import { PrivacyPage } from "./pages/PrivacyPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { UnauthorizedPage } from "./pages/UnauthorizedPage";

export function AppRoutes() {
  return (
    <Routes>
      {/* 1. Public Authentication Routes (Wrapped in AuthLayout) */}
      <Route element={<PublicOnlyRoute />}>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterTenantPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/accept-invite" element={<AcceptInvitePage />} />
        </Route>
      </Route>

      {/* 2. Platform Super Admin Routes */}
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route element={<SuperAdminGuard />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
          <Route path="/admin/tenants" element={<AdminTenantsPage />} />
          <Route path="/admin/plans" element={<AdminPlansPage />} />
          <Route path="/admin/audit-logs" element={<AdminAuditLogsPage />} />
        </Route>
      </Route>

      {/* 3. Tenant Protected Application Routes (Wrapped in AppLayout) */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />

          {/* Workforce HRM */}
          <Route path="/employees" element={<EmployeesPage />} />
          <Route path="/employees/:id" element={<EmployeeDetailPage />} />
          <Route path="/departments" element={<DepartmentsPage />} />
          <Route path="/attendance" element={<AttendancePage />} />
          <Route path="/leaves" element={<LeavesPage />} />
          <Route element={<PlanGate planMin="professional" />}>
            <Route path="/payroll" element={<PayrollPage />} />
          </Route>

          {/* Projects & Operations */}
          <Route element={<PlanGate planMin="starter" />}>
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/inventory" element={<InventoryPage />} />
          </Route>
          <Route path="/tasks" element={<TasksPage />} />

          {/* Business & Growth */}
          <Route element={<PlanGate planMin="professional" />}>
            <Route path="/finance" element={<FinancePage />} />
            <Route path="/recruitment" element={<RecruitmentPage />} />
          </Route>
          <Route element={<PlanGate planMin="starter" />}>
            <Route path="/crm" element={<CrmPage />} />
          </Route>

          {/* Collaboration & Settings */}
          <Route path="/chats" element={<ChatPage />} />
          <Route element={<PlanGate planMin="enterprise" />}>
            <Route path="/ai" element={<AiAssistantPage />} />
          </Route>
          <Route path="/billing" element={<BillingPage />} />
          <Route path="/billing/success" element={<BillingPage />} />
          <Route path="/billing/cancel" element={<BillingPage />} />
          <Route path="/upgrade-required" element={<UpgradeRequiredPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
      </Route>

      {/* 4. Fallback & Legal Public Routes */}
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/403" element={<UnauthorizedPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
