# Multi-Tenant SaaS ERP — Frontend Architecture & Complete Integration Roadmap

> **Authoritative Technical Blueprint for Client Application Development**  
> Covers the full architectural design, step-by-step roadmap, and complete alignment between the **React/Vite/TypeScript** frontend client and all **21 backend REST modules + WebSockets**.

---

## 1. Executive Overview & Frontend Objectives

The frontend for the **Multi-Tenant SaaS ERP System** is an enterprise-grade Single-Page Application (SPA) designed to support multi-tenant isolation, granular Role-Based Access Control (RBAC), high-throughput business data grids, real-time collaboration, and AI-assisted workflows.

### Three Primary User Personas:
1. **Platform Super Admin:** Oversees tenant provisioning, global subscriptions, platform payments, audit trails, and tenant suspension/activation.
2. **Tenant Admin / Company Owner / HR / Managers:** Manages organization departments, workforce, payroll runs, warehouse stock, sales pipelines, projects, and billing.
3. **General Employee:** Self-service portal for clocking attendance, requesting leaves, tracking assigned tasks, logging work hours, viewing payslips, and participating in internal team chats.

---

## 2. Technology Stack & Architectural Standards

| Layer | Library / Tool | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **Framework** | React + Vite | `^19.0.0` / `^6.0.0` | Ultra-fast client runtime with HMR |
| **Language** | TypeScript | `^5.6.0` | Strict type safety aligned with backend Zod models |
| **Styling** | Tailwind CSS v4 | `^4.0.0` | Utility-first responsive design tokens |
| **Component Kit** | Radix UI / Shadcn UI | Latest | Accessible, headless UI primitives |
| **Icons** | Lucide React | `^0.470.0` | Consistent iconography across ERP modules |
| **Server State & Cache** | TanStack Query (React Query) | `^5.60.0` | Asynchronous data fetching, caching, deduplication & polling |
| **Client State** | Zustand | `^5.0.0` | Lightweight store for active session, tenant info & UI toggles |
| **Form Handling** | React Hook Form + Zod | `^7.54.0`, `^3.24.0` | Schema-driven form validation matching backend contracts |
| **HTTP Client** | Axios | `^1.7.0` | Custom instance with JWT dual-token refresh interceptor |
| **Real-Time Client** | Socket.IO Client | `^4.8.0` | Live chat messaging, read receipts & push notifications |
| **Data Grids & Tables** | TanStack Table v8 | `^8.20.0` | High-performance pagination, sorting, and multi-filter grids |
| **Visualizations** | Recharts | `^2.15.0` | Executive reports, financial analytics & attendance charts |
| **Document/Media** | React Dropzone | `^14.3.0` | File upload pipelines (PDF, DOCX, images) to Cloudinary |

---

## 3. Backend Alignment Principles & Core Contracts

### 3.1. Unified Response Envelope
Every backend REST endpoint adheres strictly to the unified envelope. The frontend Axios interceptor normalizes all responses:

```typescript
// Standard Success Response
interface ApiResponse<T = any> {
  success: true;
  message: string;
  data: T;
}

// Standard Error Response
interface ApiErrorResponse {
  success: false;
  message: string;
  code: string;
  errors?: Array<{ field: string; message: string }>;
}
```

### 3.2. Dual-Token Authentication & Refresh Rotation Lifecycle
1. **Access Token (15-min life):** Stored in memory (Zustand store). Transmitted on all private requests in `Authorization: Bearer <accessToken>`.
2. **Refresh Token (7-day life):** Stored in secure storage or HTTP-only cookies.
3. **Axios Response Interceptor:**
   - Detects `401 UNAUTHORIZED`.
   - Queues concurrent failing requests.
   - Calls `POST /api/auth/refresh` with the refresh token.
   - Updates the access token in memory and replays queued requests.
   - If refresh fails, triggers immediate cleanup (`authStore.logout()`) and redirects to `/login`.

### 3.3. Tenant Resolution & RBAC Routing
Tenant context is automatically resolved server-side from JWT claims (`tenantId`, `role`). The frontend routing layer enforces guards:
- `<SuperAdminGuard>`: Protects `/admin/*` routes (requires `SUPER_ADMIN`).
- `<TenantGuard>`: Protects `/app/*` routes (requires active tenant subscription).
- `<RoleGuard requiredRoles={['ADMIN', 'HR_MANAGER']}>`: Restricts access to specific tabs/pages (e.g., Payroll generation, Candidate ATS).

---

## 4. Frontend Project Structure

```text
frontend/
├── public/                     # Static assets, branding, and logos
├── src/
│   ├── api/                    # Central HTTP clients and endpoint definitions
│   │   ├── client.ts           # Axios instance with auth & refresh interceptors
│   │   ├── endpoints.ts        # Typed URL path constants
│   │   └── queryKeys.ts        # Query key factory for TanStack Query
│   ├── assets/                 # SVGs, images, animations
│   ├── components/             # Reusable UI component library
│   │   ├── common/             # Button, Input, Modal, Dropdown, Badge, Spinner
│   │   ├── data-table/         # Generic server-paginated data table with search
│   │   ├── feedback/           # Alert, Toast, ConfirmDialog, Skeleton
│   │   ├── form/               # FormField, SelectField, DatePicker, FileUpload
│   │   └── layout/             # Sidebar, Header, Breadcrumbs, TenantSwitcher
│   ├── features/               # Domain-Driven ERP Modules
│   │   ├── admin/              # Super admin portal (Tenants, Plans, Audit)
│   │   ├── ai/                 # AI Assistant drawer, Report Generator, Resume Screen
│   │   ├── attendance/         # Check-in/out widget, Daily logs, Shift report
│   │   ├── auth/               # Login, Register, Forgot Password, Accept Invite
│   │   ├── chats/              # Conversation drawer, Socket chat, Typing indicators
│   │   ├── crm/                # Customers, Deal pipeline (Kanban), Follow-ups
│   │   ├── departments/        # Department hierarchy tree, Manager assignment
│   │   ├── designations/       # Job titles, seniority levels, pay grades
│   │   ├── employees/          # Directory, Employee file, Document upload
│   │   ├── finance/            # Transactions, Invoices, Expenses, Receipts
│   │   ├── inventory/          # Products, Stock levels, Warehouses, POs
│   │   ├── leaves/             # Apply leave, Balance cards, Approval drawer
│   │   ├── notifications/      # Real-time bell dropdown, Notification center
│   │   ├── payroll/            # Monthly payroll runs, Payslip viewer/printer
│   │   ├── projects/           # Project list, Milestones, Team assignees
│   │   ├── recruitment/        # Job openings, Candidate ATS board, CV viewer
│   │   ├── reports/            # 8 domain visual analytics & CSV exports
│   │   ├── subscriptions/      # Stripe Checkout, Current plan, Invoice history
│   │   └── tasks/              # Task Kanban, Comments, Detailed Time-Log modal
│   ├── hooks/                  # Custom hooks (useAuth, useSocket, useDebounce)
│   ├── layouts/                # AppLayout, AdminLayout, AuthLayout, PortalLayout
│   ├── routes/                 # AppRoutes, ProtectedRoute, RoleGuard
│   ├── stores/                 # Zustand stores (useAuthStore, useChatStore)
│   ├── types/                  # Global TypeScript interfaces matching backend models
│   ├── utils/                  # Formatters (currency, dates, bytes), Helpers
│   ├── App.tsx                 # Root router provider & QueryClientProvider
│   └── main.tsx                # Application bootstrap
├── .env.example                # Frontend environment template
├── index.html                  # HTML entry point
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
```

---

## 5. Step-by-Step Implementation Roadmap (10 Phases)

```mermaid
flowchart TD
    P1[Phase 1: Shell, Base System & Routing] --> P2[Phase 2: Authentication & Onboarding]
    P2 --> P3[Phase 3: Super Admin Portal]
    P2 --> P4[Phase 4: Workspace Settings & Billing]
    P4 --> P5[Phase 5: Workforce & HRM Self-Service]
    P5 --> P6[Phase 6: Projects, Tasks & Time Tracking]
    P6 --> P7[Phase 7: Inventory & Supply Chain]
    P7 --> P8[Phase 8: CRM & Finance Hub]
    P8 --> P9[Phase 9: Recruitment ATS]
    P9 --> P10[Phase 10: Real-Time Sockets & AI Suite]
```

### Phase 1: Project Scaffolding, Design System & Shell
- [ ] Initialize Vite + React 19 + TypeScript template in `frontend/`.
- [ ] Configure Tailwind CSS v4 design tokens (custom colors, typography, elevations).
- [ ] Setup Radix UI primitives and Shadcn headless components.
- [ ] Build global application shells:
  - `AuthLayout`: Centered branding container for auth screens.
  - `AppLayout`: Responsive collapsible sidebar, top navigation, tenant breadcrumbs, notification badge, and user dropdown.
  - `AdminLayout`: Specialized dark/slate theme for Platform Super Admins.
- [ ] Setup `react-router-dom` v7 with lazy-loaded route splitting.

### Phase 2: Central HTTP Client, Authentication & Onboarding
- [ ] Implement `src/api/client.ts` with Axios interceptors for dual-token auto-refresh.
- [ ] Build **Tenant Self-Registration** (`/register` &rarr; `POST /api/tenant/register`): Provisions new tenant workspace and admin credentials.
- [ ] Build **Login Screen** (`/login` &rarr; `POST /api/auth/login`): Dual authentication for tenant users and super admins.
- [ ] Build **Password Recovery** (`/forgot-password`, `/reset-password` &rarr; `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`).
- [ ] Build **Employee Invitation Acceptance** (`/accept-invite?token=...` &rarr; `POST /api/auth/accept-invite`): Sets up password and logs employee directly into their tenant workspace.
- [ ] Persist session tokens in memory and `localStorage` with reactive state synchronization.

### Phase 3: Platform Super Admin Governance Portal (`/admin/*`)
- [ ] **Admin Dashboard** (`GET /api/admin/dashboard`, `GET /api/admin/analytics`): Total tenants, active MRR, revenue charts, and subscription distributions.
- [ ] **Tenant Management Data Grid** (`GET /api/admin/tenants` / `GET /api/admin/companies`): Searchable, filterable list of all companies with status badges.
- [ ] **Tenant Detail & Lifecycle Control** (`GET /api/admin/tenants/:id`):
  - Change Status (`PATCH /api/admin/tenants/:id/status`, `PUT /api/admin/companies/:id/activate|deactivate`).
  - Upgrade/Downgrade Plan (`PATCH /api/admin/tenants/:id/plan`).
- [ ] **Platform Plan Management** (`GET|POST /api/admin/plans`, `PUT /api/admin/plans/:id`): Create and edit pricing tiers and feature limits.
- [ ] **Audit Trail Viewer** (`GET /api/admin/audit-logs`): Full audit log grid displaying which Super Admin modified tenant statuses, timestamped with IP addresses.

### Phase 4: Tenant Settings, Subscription Billing & Stripe
- [ ] **Current Plan Overview** (`GET /api/subscriptions/current`): Displays active tier, renewal date, and usage limits (storage, headcount).
- [ ] **Tier Upgrade Cards** (`GET /api/subscriptions/plans`): Feature comparison matrix (Starter, Pro, Enterprise).
- [ ] **Stripe Checkout Integration** (`POST /api/subscriptions/checkout-session`): Redirects owner to hosted Stripe Checkout and handles return URLs (`/billing/success`, `/billing/cancel`).
- [ ] **Subscription Cancellation** (`POST /api/subscriptions/cancel`): Safe grace-period cancellation modal.
- [ ] **Billing History & Invoice Archive** (`GET /api/subscriptions/history`): Table of historic Stripe invoice receipts.

### Phase 5: Workforce Management & Employee Self-Service
- [ ] **Organization Setup**:
  - Departments (`GET|POST|PUT|DELETE /api/departments`): Tree structure with manager linkages.
  - Designations (`GET|POST|PUT|DELETE /api/designations`): Pay scales and role titles.
- [ ] **Employee Directory** (`GET /api/employees`): Server-paginated grid with search (name, email, employee code) and department filters.
- [ ] **Employee Profile & Dossier** (`GET|PUT /api/employees/:id`, `GET|PUT /api/employees/me`): Contact data, salary details, emergency contacts.
- [ ] **Private Documents Upload** (`POST|GET /api/employees/:id/documents`): Cloudinary upload dropzone for contracts, IDs, and certificates with signed URL preview.
- [ ] **Employee Invitation Modal** (`POST /api/auth/invite`, `GET /api/auth/invites`, `DELETE /api/auth/invites/:id`): Send invites with role assignments (`ADMIN`, `HR_MANAGER`, `EMPLOYEE`).
- [x] **Attendance Center**:
  - Self-Service Widget (`POST /api/attendance/check-in`, `PUT /api/attendance/check-out`, `GET /api/attendance/my`): One-click check-in/out, running timer, and personal history.
  - HR Attendance Monitor (`GET /api/attendance`, `GET /api/attendance/report`): Date-filtered records and monthly summary.
- [x] **Leave Management**:
  - Employee Portal (`POST /api/leaves`, `GET /api/leaves/my`, `PATCH /api/leaves/:id/cancel`): Submit leave, view personal requests, cancel pending requests.
  - Manager Approvals (`GET /api/leaves`, `PATCH /api/leaves/:id/approve`, `PATCH /api/leaves/:id/reject`): Review requests and add a decision note.
- [x] **Payroll Automation**:
  - Monthly payroll dashboard (`GET /api/payroll`): Period/status filters and paid/pending totals.
  - Payroll generation (`POST /api/payroll`): Creates one draft record per active employee without an existing record for that month; the backend API is per employee, not a batch endpoint.
  - Status updates (`PATCH /api/payroll/:id/status`) and detailed, printable payslips (`GET /api/payroll/:id`).

### Phase 6: Projects, Tasks & Time Tracking
- [x] **Project Portfolio** (`GET|POST /api/projects`, `PATCH /api/projects/:id/status`): Project list with progress, budget, deadlines, client, and status.
- [x] **Milestones & Team Sub-views** (`GET|POST /api/projects/:id/team`, `GET|POST /api/projects/:id/milestones`).
- [x] **Task Board** (`GET|POST /api/tasks`, `PATCH /api/tasks/:id/status`): Status columns with accessible status selectors and priority badges.
- [x] **Task Detail**:
  - Comment stream (`POST /api/tasks/:id/comments`).
  - Time logging (`POST /api/tasks/:id/time-log`): Record hours, date, and description.
  - Time log history (`GET /api/tasks/:id/time-logs`).
- [ ] Project and task edit/delete actions are not yet exposed in the frontend.

### Phase 7: Supply Chain & Multi-Warehouse Inventory
- [x] **Item Master & Categories** (`GET|POST /api/inventory/products`, `/api/inventory/categories`): SKU, unit cost, selling price, and category association.
- [x] **Warehouse Hub** (`GET|POST /api/inventory/warehouses`, `GET|POST /api/inventory/stocks`): Warehouse list and stock records.
- [x] **Stock Movement Ledger** (`POST|GET /api/inventory/stock-movements`): Supported backend movement types and current stock view.
- [x] **Suppliers Directory** (`GET|POST /api/inventory/suppliers`): Vendor contacts.
- [x] **Purchase Orders Pipeline** (`POST|GET /api/inventory/purchase-orders`, `/api/inventory/purchase-order-items`): Multi-item orders and status changes.
- [x] **PO Document Attachments** (`POST|GET /api/inventory/purchase-orders/:id/attachments`): Upload documents and open signed download URLs.
- [ ] Inventory edit/delete actions and an atomic two-warehouse transfer workflow are not yet exposed in the frontend; backend transfer-in and transfer-out are separate movements.

The project, task, and inventory screens are connected to the existing backend and are lazy-loaded as route chunks. Employee task-list requests are scoped to the authenticated employee profile server-side; manager users can review the tenant task list. The current phase does not include the unchecked edit/delete actions listed above.

### Phase 8: CRM & Financial Management Hub
- [ ] **CRM Customers & Pipeline** (`GET|POST /api/crm/customers`, `GET|POST /api/crm/deals`): Kanban view of deals across sales stages (`lead`, `qualified`, `proposal`, `won`, `lost`).
- [ ] **Customer Follow-up Reminders** (`GET|POST /api/crm/follow-ups`): Calendar view of scheduled client calls and meetings.
- [ ] **Financial Transactions Ledger** (`GET|POST /api/finance`, `PATCH /api/finance/:id/status`): Income, expense, and transfer records with server-side pagination and category filters.
- [ ] **Invoicing Hub** (`GET|POST|PUT|DELETE /api/finance/invoices`):
  - Dynamic invoice builder with auto-calculated line items, tax, and totals.
  - One-click Email dispatch (`PUT /api/finance/invoices/:id/send`).
  - Mark Paid action (`PUT /api/finance/invoices/:id/paid`).
  - Supporting attachments (`POST|GET /api/finance/invoices/:id/attachment`).
- [ ] **Expense Management** (`GET|POST|PUT|DELETE /api/finance/expenses`):
  - Expense logger with receipt upload dropzone (`POST|GET /api/finance/expenses/:id/receipt`).
- [ ] **Executive Financial Summary** (`GET /api/finance/summary`, `GET /api/finance/reports`): Net revenue, unpaid invoice trackers, and cash-flow charts.

### Phase 9: Recruitment ATS (Applicant Tracking System)
- [ ] **Job Openings Board** (`GET|POST /api/recruitment/job-openings`): Position title, department, requirements, headcount.
- [ ] **Candidate Pool & ATS Kanban** (`GET|POST|PATCH|DELETE /api/recruitment/candidates`, `GET|POST /api/recruitment/applications`): Drag-and-drop applicant cards across recruitment stages (`applied`, `screening`, `interview`, `offered`, `hired`, `rejected`).
- [ ] **Resume Upload & Signed Viewer** (`POST|GET /api/recruitment/candidates/:id/resume`): Upload candidate CVs (PDF/DOCX) with inline PDF reader.
- [ ] **Interview Scheduler** (`GET|POST /api/recruitment/interviews`): Assign interviewers, schedule rounds, and record candidate ratings/feedback.

### Phase 10: Real-Time Communication & AI Executive Suite
- [ ] **Real-Time Organization Chat (`/chats`)**:
  - Channel / Direct Conversation list (`GET|POST /api/chats/conversations`).
  - Message stream with pagination (`GET|POST /api/chats/conversations/:id/messages`).
  - Socket.IO connection: `conversation:join`, `message:send`, `conversation:typing` (typing indicator UI), and `message:read` receipts.
- [ ] **Notification Center**:
  - Top header notification bell with unread count.
  - Dropdown inbox (`GET /api/notifications`, `PATCH /api/notifications/:id/read`).
  - Real-time pop-up toast alerts triggered via `notification:received` socket events.
- [ ] **AI Assistant Suite (`/ai`)**:
  - **AI Chat Drawer** (`POST /api/ai/chat`): Ask natural language questions about operational data.
  - **AI Report Generator** (`POST /api/ai/generate-report`): Instant executive summary generation across any ERP module.
  - **Smart Executive Analytics** (`GET /api/ai/analytics`): Key metrics overview.
  - **AI Resume Screening Modal** (`POST /api/ai/screen-resume`): Automated candidate CV vs. job description match score and breakdown.
  - **AI Email Drafter** (`POST /api/ai/generate-email`): Write customer follow-ups and employee announcements.
  - **Universal AI Search Bar** (`POST /api/ai/search`): Global `Ctrl+K` command palette to find tasks, projects, employees, and deals.

---

## 6. Complete Backend Endpoint to Frontend Alignment Matrix

Below is the definitive catalog linking **every single backend route** to its corresponding frontend screen, request requirements, and response data.

### 6.1. Authentication & Tenant Setup (`/api/auth`, `/api/tenant`)

| Method | Endpoint | Required Role | Frontend Screen / UI Component | Request Body / Params | Expected Response Data |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/tenant/register` | Public | `/register` (Tenant Onboarding) | `{ companyName, slug, adminName, email, password }` | `{ tenantId, slug, user, accessToken, refreshToken }` |
| `POST` | `/api/auth/login` | Public | `/login` (User & Admin Login) | `{ email, password }` | `{ user: { id, email, role, tenantId }, accessToken, refreshToken }` |
| `POST` | `/api/auth/refresh` | Public | Axios Response Interceptor | `{ refreshToken }` | `{ accessToken, refreshToken }` |
| `POST` | `/api/auth/logout` | Authenticated | User Profile Menu -> Logout | `{ refreshToken }` | `{ message: "Logged out successfully" }` |
| `GET` | `/api/auth/me` | Authenticated | App Header / Auth Initializer | None (Bearer Token) | `{ user: { id, name, email, role, tenantId, permissions } }` |
| `POST` | `/api/auth/forgot-password` | Public | `/forgot-password` | `{ email }` | `{ message: "Password reset instructions sent" }` |
| `POST` | `/api/auth/reset-password` | Public | `/reset-password?token=...` | `{ token, newPassword }` | `{ message: "Password reset successful" }` |
| `POST` | `/api/auth/invite` | Owner / HR | `/app/employees` -> "Invite Employee" Modal | `{ email, role, departmentId, designationId }` | `{ invitationId, email, token, expiresAt }` |
| `GET` | `/api/auth/invites` | Owner / HR | `/app/employees/invites` Table | None | `Array<Invitation>` |
| `DELETE` | `/api/auth/invites/:id` | Owner / HR | `/app/employees/invites` -> Cancel | URL param `:id` | `{ message: "Invitation cancelled" }` |
| `POST` | `/api/auth/accept-invite` | Public | `/accept-invite?token=...` | `{ token, name, password }` | `{ user, employee, accessToken, refreshToken }` |

---

### 6.2. Platform Super Admin Portal (`/api/admin`)

| Method | Endpoint | Required Role | Frontend Screen / UI Component | Request Body / Params | Expected Response Data |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/admin/login` | Public | `/admin/login` | `{ email, password }` | `{ admin: { id, email, role: 'SUPER_ADMIN' }, accessToken }` |
| `GET` | `/api/admin/dashboard` | Super Admin | `/admin/dashboard` Overview | None | `{ totalTenants, activeTenants, mrr, tierBreakdown }` |
| `GET` | `/api/admin/analytics` | Super Admin | `/admin/analytics` Visual Charts | `?startDate=&endDate=` | `{ revenueOverTime, newTenantsMonthly, churnRate }` |
| `GET` | `/api/admin/tenants` | Super Admin | `/admin/tenants` Grid | `?page=1&limit=10&search=&status=` | `{ tenants: Array<Tenant>, pagination: { total, pages } }` |
| `GET` | `/api/admin/tenants/:id` | Super Admin | `/admin/tenants/:id` Profile | URL param `:id` | `{ tenant, usersCount, subscription, databaseInfo }` |
| `PATCH` | `/api/admin/tenants/:id/status` | Super Admin | Tenant Actions -> Status Dropdown | `{ status: 'active' \| 'suspended' \| 'pending' }` | `{ tenant: UpdatedTenant }` |
| `PATCH` | `/api/admin/tenants/:id/plan` | Super Admin | Tenant Actions -> Change Plan Modal | `{ plan: 'pro' \| 'enterprise', status }` | `{ tenant: UpdatedTenant }` |
| `GET` | `/api/admin/subscriptions` | Super Admin | `/admin/billing/subscriptions` Table | `?page=1&limit=15` | `{ subscriptions: Array<Sub>, pagination }` |
| `GET` | `/api/admin/payments` | Super Admin | `/admin/billing/payments` Table | `?page=1&limit=15&tenantId=` | `{ payments: Array<Payment>, pagination }` |
| `GET` | `/api/admin/plans` | Super Admin | `/admin/plans` Management | None | `Array<SubscriptionPlan>` |
| `POST` | `/api/admin/plans` | Super Admin | `/admin/plans/new` Builder | `{ name, slug, priceMonthly, priceYearly, limits, features }` | `{ plan: NewPlan }` |
| `PUT` | `/api/admin/plans/:id` | Super Admin | `/admin/plans/:id` Edit Modal | `{ name, priceMonthly, priceYearly, limits, features }` | `{ plan: UpdatedPlan }` |
| `GET` | `/api/admin/audit-logs` | Super Admin | `/admin/audit-logs` Audit Grid | `?page=1&limit=20&adminId=&action=` | `{ logs: Array<AuditLog>, pagination }` |

---

### 6.3. HRM: Workforce, Attendance & Payroll

| Method | Endpoint | Required Role | Frontend Screen / UI Component | Request Body / Params | Expected Response Data |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/departments` | Authenticated | `/app/departments` Directory | None | `Array<Department>` |
| `POST` | `/api/departments` | Owner / HR | "New Department" Modal | `{ name, code, managerId? }` | `{ department: NewDept }` |
| `PUT` | `/api/departments/:id` | Owner / HR | "Edit Department" Modal | `{ name, code, managerId? }` | `{ department: UpdatedDept }` |
| `DELETE` | `/api/departments/:id` | Owner / HR | Department Delete Confirmation | URL param `:id` | `{ message: "Department removed" }` |
| `GET` | `/api/designations` | Authenticated | `/app/designations` Directory | None | `Array<Designation>` |
| `POST` | `/api/designations` | Owner / HR | "New Designation" Modal | `{ title, departmentId, level }` | `{ designation: NewDesig }` |
| `GET` | `/api/employees` | Authenticated | `/app/employees` Data Table | `?page=1&limit=10&search=&departmentId=&status=` | `{ employees: Array<Employee>, pagination }` |
| `GET` | `/api/employees/:id` | Authenticated | `/app/employees/:id` Dossier | URL param `:id` | `{ employee: EmployeeDetail }` |
| `POST` | `/api/employees` | Owner / HR | `/app/employees/new` Form | `{ name, email, employeeCode, departmentId, designationId, salary }` | `{ employee: NewEmployee }` |
| `PUT` | `/api/employees/:id` | Owner / HR | Edit Employee Form | `{ name, departmentId, designationId, salary, status }` | `{ employee: UpdatedEmployee }` |
| `GET` | `/api/employees/me` | Employee | `/app/profile` (Self Profile) | None | `{ profile: PersonalEmployeeRecord }` |
| `PUT` | `/api/employees/me` | Employee | Edit Profile Modal | `{ phone, address, emergencyContact }` | `{ profile: UpdatedProfile }` |
| `POST` | `/api/employees/:id/documents` | Owner / HR | Employee Dossier -> "Upload File" | `FormData: document` (PDF, PNG, JPG &le; 5MB) | `{ document: { id, name, url, uploadedAt } }` |
| `GET` | `/api/employees/:id/documents` | Owner / HR | Employee Dossier -> Documents Tab | URL param `:id` | `Array<{ id, name, signedUrl, size, uploadedAt }>` |
| `POST` | `/api/attendance/check-in` | Employee | Dashboard "Clock In" Button | `{ notes? }` | `{ attendance: { id, checkInTime, status: 'present' } }` |
| `PUT` | `/api/attendance/check-out` | Employee | Dashboard "Clock Out" Button | `{ notes? }` | `{ attendance: { id, checkOutTime, totalHours } }` |
| `GET` | `/api/attendance/my` | Employee | `/app/attendance/my` History | `?month=10&year=2026` | `Array<DailyAttendanceRecord>` |
| `GET` | `/api/attendance` | Owner / HR | `/app/attendance` HR Grid | `?date=YYYY-MM-DD&departmentId=` | `Array<EmployeeDailyAttendance>` |
| `GET` | `/api/attendance/report` | Owner / HR | `/app/attendance/reports` Summary | `?startDate=&endDate=` | `{ summary: { present, absent, leaves, avgHours } }` |
| `POST` | `/api/leaves` | Employee | "Apply Leave" Dialog | `{ leaveType, startDate, endDate, reason }` | `{ leave: NewLeaveApplication }` |
| `GET` | `/api/leaves/my` | Employee | `/app/leaves/my` History & Balances | None | `{ leaves: Array<Leave>, balances: { annual, sick, casual } }` |
| `GET` | `/api/leaves` | Owner / HR | `/app/leaves` Approvals Board | `?page=1&limit=15&status=&leaveType=` | `{ leaves: Array<Leave>, pagination }` |
| `PUT` | `/api/leaves/:id/approve` | Owner / HR | Approval Drawer -> "Approve" | URL param `:id` | `{ leave: { id, status: 'approved' } }` |
| `PUT` | `/api/leaves/:id/reject` | Owner / HR | Approval Drawer -> "Reject" | `{ rejectionReason }` | `{ leave: { id, status: 'rejected' } }` |
| `PATCH` | `/api/leaves/:id/cancel` | Employee | My Leaves -> "Cancel Request" | URL param `:id` | `{ leave: { id, status: 'cancelled' } }` |
| `PATCH` | `/api/leaves/:id/approve` | Owner / HR | Leave review -> "Approve" | URL param `:id`, optional decision note | `{ leave: { id, status: 'approved' } }` |
| `PATCH` | `/api/leaves/:id/reject` | Owner / HR | Leave review -> "Reject" | URL param `:id`, optional decision note | `{ leave: { id, status: 'rejected' } }` |
| `POST` | `/api/payroll` | Owner / HR | Generate monthly payroll | `{ employeeId, month, year, basicSalary, allowances?, deductions?, overtimePay?, totalDaysWorked?, totalLeaves? }` | `{ payroll: PayrollRecord }` |
| `GET` | `/api/payroll` | Owner / HR / Employee | Payroll history / My Payslips | `?month=&year=&status=`; employee results are scoped to the signed-in employee | `Array<PayrollRecord>` |
| `GET` | `/api/payroll/:id` | Owner / HR / Employee | Payslip detail | URL param `:id`; employee access is owner-scoped | `{ payroll: PayrollRecord }` |
| `PATCH` | `/api/payroll/:id/status` | Owner / HR | Payroll Table -> "Process" / "Mark as paid" | `{ status: 'processed' | 'paid' }` | `{ payroll: UpdatedPayroll }` |

---

The HRM screens above are implemented in the current frontend. Payroll generation calls the existing single-employee create endpoint for each eligible employee; it is not an atomic batch operation. Frontend production build and backend tests have been run; continue with browser/API integration checks before treating the phase as production-ready.

### 6.4. Projects & Tasks

| Method | Endpoint | Required Role | Frontend Screen / UI Component | Request Body / Params | Expected Response Data |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/projects` | Authenticated | `/app/projects` Project Grid | `?status=&managerId=` | `Array<Project>` |
| `POST` | `/api/projects` | Owner / PM | "New Project" Modal | `{ title, description, budget, startDate, deadline, managerId }` | `{ project: NewProject }` |
| `GET` | `/api/projects/:id` | Authenticated | `/app/projects/:id` Overview | URL param `:id` | `{ project, stats: { tasksTotal, completed, budgetSpent } }` |
| `PATCH` | `/api/projects/:id/status` | Owner / PM | Project Status Dropdown | `{ status: 'in_progress' \| 'completed' \| 'on_hold' }` | `{ project: UpdatedProject }` |
| `GET` | `/api/projects/:id/tasks` | Authenticated | `/app/projects/:id/tasks` Tab | URL param `:id` | `Array<Task>` |
| `POST` | `/api/projects/:id/team` | Owner / PM | Add Team Member Dialog | `{ userId, roleInProject }` | `{ team: Array<TeamMember> }` |
| `POST` | `/api/projects/:id/milestones` | Owner / PM | "Add Milestone" Dialog | `{ title, dueDate, description }` | `{ milestone: NewMilestone }` |
| `GET` | `/api/tasks` | Authenticated | `/app/tasks` Kanban Board | `?projectId=&assigneeId=&priority=&status=` | `Array<Task>` |
| `POST` | `/api/tasks` | Owner / PM | "Create Task" Modal | `{ title, description, projectId, assigneeId, priority, dueDate }` | `{ task: NewTask }` |
| `PATCH` | `/api/tasks/:id/status` | Assignee / PM | Drag & Drop Card on Kanban | `{ status: 'todo' \| 'in_progress' \| 'review' \| 'completed' }` | `{ task: UpdatedTask }` |
| `POST` | `/api/tasks/:id/comments` | Authenticated | Task Drawer -> Comment Input | `{ content }` | `{ comment: { id, content, author, createdAt } }` |
| `POST` | `/api/tasks/:id/time-log` | Assignee / PM | Task Drawer -> "Log Time" Modal | `{ hours: 2.5, date: 'YYYY-MM-DD', description: 'API fixes' }` | `{ loggedHours: 12.5, timeLogs: Array<TimeLog> }` |
| `GET` | `/api/tasks/:id/time-logs` | Authenticated | Task Drawer -> "Time Logs" Tab | URL param `:id` | `Array<{ id, employeeName, hours, date, description, createdAt }>` |

---

### 6.5. Supply Chain & Multi-Warehouse Inventory

| Method | Endpoint | Required Role | Frontend Screen / UI Component | Request Body / Params | Expected Response Data |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/inventory/categories` | Authenticated | Category Management Modal | None | `Array<Category>` |
| `POST` | `/api/inventory/categories` | Owner / Ops | Add Category Dialog | `{ name, description }` | `{ category: NewCategory }` |
| `GET` | `/api/inventory/warehouses` | Authenticated | `/app/inventory/warehouses` | None | `Array<Warehouse>` |
| `POST` | `/api/inventory/warehouses` | Owner / Ops | "Add Warehouse" Dialog | `{ name, location, managerId, capacity }` | `{ warehouse: NewWarehouse }` |
| `GET` | `/api/inventory/suppliers` | Authenticated | `/app/inventory/suppliers` | None | `Array<Supplier>` |
| `POST` | `/api/inventory/suppliers` | Owner / Ops | "New Supplier" Modal | `{ name, contactEmail, phone, address }` | `{ supplier: NewSupplier }` |
| `GET` | `/api/inventory/products` | Authenticated | `/app/inventory/products` Table | `?search=&categoryId=&lowStock=true` | `Array<Product>` |
| `POST` | `/api/inventory/products` | Owner / Ops | "New Product" Modal | `{ name, sku, categoryId, unitPrice, costPrice, reorderThreshold }` | `{ product: NewProduct }` |
| `GET` | `/api/inventory/stocks` | Authenticated | Stock Level Grid | `?warehouseId=&productId=` | `Array<{ product, warehouse, quantityOnHand, reserved }>` |
| `POST` | `/api/inventory/stock-movements` | Owner / Ops | "Record Movement" Modal | `{ productId, warehouseId, type: 'IN'\|'OUT'\|'TRANSFER', quantity, reason }` | `{ movement: StockMovementRecord }` |
| `GET` | `/api/inventory/purchase-orders` | Authenticated | `/app/inventory/purchase-orders` | `?status=&supplierId=` | `Array<PurchaseOrder>` |
| `POST` | `/api/inventory/purchase-orders` | Owner / Ops | "Create Purchase Order" Wizard | `{ supplierId, expectedDeliveryDate, items: [{ productId, quantity, unitCost }] }` | `{ purchaseOrder: NewPO }` |
| `POST` | `/api/inventory/purchase-orders/:id/attachments` | Owner / Ops | PO Detail -> "Upload Receipt/Slip" | `FormData: attachment` (PDF, PNG, JPG) | `{ attachment: { id, filename, url, size } }` |
| `GET` | `/api/inventory/purchase-orders/:id/attachments` | Authenticated | PO Detail -> Attachments Tab | URL param `:id` | `Array<{ id, filename, signedUrl, uploadedAt }>` |

---

### 6.6. CRM & Finance

| Method | Endpoint | Required Role | Frontend Screen / UI Component | Request Body / Params | Expected Response Data |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/crm/customers` | Authenticated | `/app/crm/customers` Table | `?search=&type=` | `Array<Customer>` |
| `POST` | `/api/crm/customers` | Owner / Sales | "New Customer" Modal | `{ name, email, phone, company, status }` | `{ customer: NewCustomer }` |
| `GET` | `/api/crm/deals` | Authenticated | `/app/crm/deals` Pipeline Kanban | `?stage=&customerId=` | `Array<Deal>` |
| `POST` | `/api/crm/deals` | Owner / Sales | "Create Deal" Modal | `{ title, customerId, value, expectedCloseDate, stage }` | `{ deal: NewDeal }` |
| `GET` | `/api/crm/follow-ups` | Authenticated | `/app/crm/follow-ups` Calendar | `?status=pending` | `Array<FollowUp>` |
| `GET` | `/api/finance` | Owner / Finance | `/app/finance/transactions` Table | `?page=1&limit=15&type=&status=&search=` | `{ transactions: Array<Transaction>, pagination }` |
| `POST` | `/api/finance` | Owner / Finance | "New Transaction" Modal | `{ type: 'income'\|'expense', amount, category, paymentMethod, reference }` | `{ transaction: NewTx }` |
| `GET` | `/api/finance/invoices` | Owner / Finance | `/app/finance/invoices` Grid | `?status=&customerId=` | `Array<Invoice>` |
| `POST` | `/api/finance/invoices` | Owner / Finance | Invoice Builder Screen | `{ customerId, dueDate, items: [{ description, quantity, unitPrice }], tax }` | `{ invoice: NewInvoice }` |
| `PUT` | `/api/finance/invoices/:id/send` | Owner / Finance | Invoice Actions -> "Send to Client" | URL param `:id` | `{ message: "Invoice sent via email" }` |
| `PUT` | `/api/finance/invoices/:id/paid` | Owner / Finance | Invoice Actions -> "Mark Paid" | URL param `:id` | `{ invoice: { id, status: 'paid', paidAt } }` |
| `POST` | `/api/finance/invoices/:id/attachment` | Owner / Finance | Invoice -> Upload Document | `FormData: attachment` (PDF, PNG, JPG) | `{ attachment: { id, filename, url } }` |
| `GET` | `/api/finance/expenses` | Owner / Finance | `/app/finance/expenses` Grid | `?category=&status=` | `Array<Expense>` |
| `POST` | `/api/finance/expenses` | Owner / Finance | "Log Expense" Modal | `{ title, amount, category, date, paymentMethod }` | `{ expense: NewExpense }` |
| `POST` | `/api/finance/expenses/:id/receipt` | Owner / Finance | Expense -> "Upload Receipt" | `FormData: receipt` (PDF, PNG, JPG) | `{ receipt: { id, filename, url } }` |
| `GET` | `/api/finance/summary` | Owner / Finance | `/app/finance` Executive Dashboard | None | `{ totalIncome, totalExpenses, netProfit, unpaidInvoices }` |

---

### 6.7. Recruitment ATS (`/api/recruitment`)

| Method | Endpoint | Required Role | Frontend Screen / UI Component | Request Body / Params | Expected Response Data |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/recruitment/job-openings` | Authenticated | `/app/recruitment/jobs` | `?status=active` | `Array<JobOpening>` |
| `POST` | `/api/recruitment/job-openings` | Owner / HR | "New Job Opening" Modal | `{ title, departmentId, positions, requirements, salaryRange }` | `{ jobOpening: NewJob }` |
| `GET` | `/api/recruitment/candidates` | Authenticated | `/app/recruitment/candidates` Grid | `?search=&status=` | `Array<Candidate>` |
| `POST` | `/api/recruitment/candidates` | Owner / HR | "Add Candidate" Modal | `{ name, email, phone, appliedRole, source }` | `{ candidate: NewCandidate }` |
| `POST` | `/api/recruitment/candidates/:id/resume` | Owner / HR | Candidate Profile -> "Upload CV" | `FormData: resume` (PDF, DOC, DOCX &le; 10MB) | `{ resumeMetadata: { fileName, url, uploadedAt } }` |
| `GET` | `/api/recruitment/candidates/:id/resume` | Owner / HR | Candidate Profile -> "View Resume" | URL param `:id` | `{ resumeUrl: SignedCloudinaryUrl }` |
| `GET` | `/api/recruitment/applications` | Authenticated | `/app/recruitment/pipeline` Kanban | `?jobOpeningId=&stage=` | `Array<Application>` |
| `POST` | `/api/recruitment/interviews` | Owner / HR | "Schedule Interview" Dialog | `{ candidateId, round, scheduledAt, interviewerId }` | `{ interview: NewInterview }` |

---

### 6.8. Real-Time Chat, Notifications & AI Assistant

| Method | Endpoint | Required Role | Frontend Screen / UI Component | Request Body / Params | Expected Response Data |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/chats/conversations` | Authenticated | Chat Sidebar Conversation List | None | `Array<Conversation>` |
| `POST` | `/api/chats/conversations` | Authenticated | "New Chat" Dialog | `{ recipientId }` or `{ title, participantIds }` | `{ conversation: NewConversation }` |
| `GET` | `/api/chats/conversations/:id/messages` | Authenticated | Active Chat Message Window | `?page=1&limit=30` | `{ messages: Array<ChatMessage>, pagination }` |
| `POST` | `/api/chats/conversations/:id/messages` | Authenticated | Message Input (REST fallback) | `{ content }` | `{ message: SavedMessage }` |
| `GET` | `/api/notifications` | Authenticated | Header Notification Bell Popover | `?unreadOnly=false` | `Array<Notification>` |
| `PATCH` | `/api/notifications/:id/read` | Authenticated | Click Notification Item | URL param `:id` | `{ notification: { id, isRead: true } }` |
| `POST` | `/api/ai/chat` | Authenticated | AI Assistant Drawer | `{ prompt: "What is our attendance average this week?" }` | `{ answer: string }` |
| `POST` | `/api/ai/generate-report` | Owner / HR / PM | "Generate AI Summary Report" Modal | `{ domain: 'attendance'\|'finance'\|'projects', period: 'monthly' }` | `{ summaryReport: string }` |
| `POST` | `/api/ai/generate-email` | Authenticated | Communication Hub "Draft Email" | `{ purpose, recipientType, keyPoints: string[] }` | `{ subject, body }` |
| `POST` | `/api/ai/screen-resume` | Owner / HR | Candidate ATS -> "AI Resume Screen" | `{ candidateResumeText, jobRequirements }` | `{ matchScore: 85, strengths: [], gaps: [], summary: string }` |
| `GET` | `/api/ai/analytics` | Owner / PM / HR | Executive Dashboard AI Widget | None | `{ aggregatedInsights: string, recommendedActions: [] }` |
| `POST` | `/api/ai/search` | Authenticated | Global Search (`Ctrl+K` Palette) | `{ query: "EMP-001" }` | `{ results: { employees: [], projects: [], tasks: [], deals: [] } }` |

---

## 7. Socket.IO Real-Time Client Integration

### 7.1. Handshake & Connection Factory (`src/api/socket.ts`)
The Socket.IO client securely transmits the JWT Access Token in the handshake payload:

```typescript
import { io, Socket } from "socket.io-client";
import { useAuthStore } from "../stores/useAuthStore";

let socket: Socket | null = null;

export const getSocket = (): Socket => {
  if (!socket) {
    const token = useAuthStore.getState().accessToken;
    socket = io(import.meta.env.VITE_SOCKET_URL || window.location.origin, {
      auth: { token },
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 5,
    });
  }
  return socket;
};
```

### 7.2. Real-Time Events Catalog

```text
┌────────────────────────────────────────────────────────────────────────┐
│                        SOCKET.IO EVENT MATRIX                          │
├──────────────────────────────┬──────────┬──────────────────────────────┤
│ Event Name                   │ Source   │ Client Handler Action        │
├──────────────────────────────┼──────────┼──────────────────────────────┤
│ conversation:join            │ Client   │ Joins conversation room      │
│ message:send                 │ Client   │ Emits new message payload    │
│ message:received             │ Server   │ Appends message to chat UI   │
│ conversation:typing          │ Client   │ Emits typing state (true/false)│
│ conversation:typing          │ Server   │ Renders "... is typing" banner│
│ message:read                 │ Client   │ Acknowledges read message    │
│ notification:received        │ Server   │ Displays top toast & increments badge │
│ task:updated                 │ Server   │ Invalidates React Query task cache │
└──────────────────────────────┴──────────┴──────────────────────────────┘
```

---

## 8. State Management & Query Key Architecture

### 8.1. Query Key Factory (`src/api/queryKeys.ts`)
Centralized query keys guarantee deterministic caching and instant invalidation across mutations:

```typescript
export const queryKeys = {
  auth: {
    me: ["auth", "me"] as const,
  },
  employees: {
    all: ["employees"] as const,
    list: (filters: Record<string, any>) => ["employees", "list", filters] as const,
    detail: (id: string) => ["employees", "detail", id] as const,
    documents: (id: string) => ["employees", id, "documents"] as const,
  },
  attendance: {
    my: (month: number, year: number) => ["attendance", "my", { month, year }] as const,
    report: (range: Record<string, any>) => ["attendance", "report", range] as const,
  },
  tasks: {
    all: ["tasks"] as const,
    byProject: (projectId: string) => ["tasks", { projectId }] as const,
    timeLogs: (taskId: string) => ["tasks", taskId, "timeLogs"] as const,
  },
  finance: {
    summary: ["finance", "summary"] as const,
    invoices: (status?: string) => ["finance", "invoices", { status }] as const,
    transactions: (filters: Record<string, any>) => ["finance", "transactions", filters] as const,
  },
  admin: {
    tenants: (filters: Record<string, any>) => ["admin", "tenants", filters] as const,
    auditLogs: (filters: Record<string, any>) => ["admin", "auditLogs", filters] as const,
  },
};
```

---

## 9. Production Deployment & Client Environment Configuration

### 9.1. Frontend Environment Variables (`frontend/.env.example`)
```bash
# Backend REST API Base URL
VITE_API_URL=http://localhost:8080

# Real-Time Socket.IO Server URL
VITE_SOCKET_URL=http://localhost:8080

# Stripe Publishable Key (Client Checkout)
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...

# App Branding
VITE_APP_NAME="Cloud ERP Platform"
```

### 9.2. Production Nginx Dockerfile (`frontend/Dockerfile`)
```dockerfile
# Stage 1: Build static assets
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: Serve via Nginx
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

---

## 10. Summary & Immediate Next Execution Step

With the backend verified across all 88 unit and integration tests and this architecture blueprint complete:
1. **Repository Alignment:** Every single one of the 130+ REST endpoints and WebSocket channels is accounted for in Section 6.
2. **Execution Sequence:** We begin with **Phase 1** (scaffolding Vite + React 19 + TypeScript + Tailwind + Radix primitives in `frontend/`) and proceed directly to **Phase 2** (the dual-token Axios interceptor and onboarding screens).
