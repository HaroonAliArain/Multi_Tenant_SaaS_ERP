# Multi-Tenant SaaS ERP System (Backend Architecture & Comprehensive Project Report)

> **Enterprise-Grade Multi-Tenant Cloud ERP Backend**  
> Built with Node.js, Express.js (v5), MongoDB, and Redis. Features a **Database-per-Tenant** isolation strategy, dynamic Mongoose connection caching, granular Role-Based Access Control (RBAC), and 19 domain-driven ERP business modules.

---

## 1. Executive Summary & Project Status

### 📊 Current Project Stage: **Backend Integration & Production Hardening**
Core ERP REST modules and background processors are implemented; production hardening, external service configuration, and recovery verification remain.

- **Implemented:** Core domain REST modules, database-per-tenant connection resolution, JWT dual-token auth, workforce self-service, employee document uploads, candidate resume uploads, purchase order attachments, expense & invoice receipts, authenticated employee invitation flow (`/api/auth/invite`, `/api/auth/accept-invite`), BullMQ background job queues (payroll generation, subscription reconciliation, batch notifications, AI pre-aggregation), detailed task time-log history, list pagination/search/filtering (employees, leaves, finance), super admin audit logging (`/api/admin/audit-logs`), Stripe billing & webhook reconciliation, and OpenAI integration endpoints.
- **Production hardening added:** Enforced MFA for company owners and super admins, a separate BullMQ worker service, blocking CI checks, API-backed Cypress journeys, and encrypted Cloudflare R2 backup/restore tooling.
- **Still required / Next Milestones:** Configure production secrets, R2 bucket lifecycle and encryption-key custody, provision domain/TLS certificates, verify restores on a separate deployment, and add queue producers for background work where needed.

---

## 2. Multi-Tenancy Strategy & Architecture

The platform operates on a **Hybrid Database-per-Tenant** architecture to deliver bank-grade data security, strict regulatory compliance, and total tenant data isolation:

```
                                  +-----------------------+
                                  |   Incoming Request    |
                                  +-----------+-----------+
                                              |
                                              v
                                  +-----------------------+
                                  | Express v5 App / CORS |
                                  | Rate Limit / Helmet   |
                                  +-----------+-----------+
                                              |
                                              v
                                  +-----------------------+
                                  |    Auth Middleware    |
                                  | (Verifies JWT Claims) |
                                  +-----------+-----------+
                                              |
                                              v
                                  +-----------------------+
                                  | Tenant Context        |
                                  | Middleware            |
                                  +-----------+-----------+
                                              |
                         +--------------------+--------------------+
                         |                                         |
                         v                                         v
          +------------------------------+          +------------------------------+
          |      Platform Database       |          |       Tenant Database        |
          |       (Central MongoDB)      |          |      (Isolated MongoDB)      |
          +------------------------------+          +------------------------------+
          | • Tenant Metadata            |          | • Tenant Users & Roles       |
          | • Subscriptions & Tiers      |          | • Employees & Departments    |
          | • Super Admin Accounts       |          | • Attendance, Leaves, Payroll|
          | • System Audit & Config      |          | • Inventory, CRM, Projects   |
          +------------------------------+          +------------------------------+
```

### Key Multi-Tenancy Principles:
1. **Platform Database (`Platform DB`):** Stores global metadata, tenant records, subscription plans, platform admins, and database connection mapping.
2. **Tenant Databases (`tenant_<id>`):** Dedicated, physically separate databases provisioned automatically upon tenant sign-up. Each organization’s data (HR, Finance, Inventory, CRM, Users) is stored in its own isolated database.
3. **Dynamic Connection Pool Manager (`backend/src/config/tenantDb.js`):**
   - Implements an in-memory connection cache (`Map<string, Connection>`).
   - Dynamically spawns Mongoose connections via `mongoose.createConnection(MONGODB_URI, { dbName })` upon request.
   - Auto-reuses active pool connections to minimize handshake latency and prevent socket exhaustion.
4. **Dynamic Model Binding (`backend/src/core/utils/getTenantModel.js`):**
   - Automatically scopes and binds schemas to the active tenant connection (`connection.models[modelName] || connection.model(modelName, schema)`).

---

## 3. Technology Stack

| Domain | Technology / Library | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **Runtime** | Node.js (ES Modules `"type": "module"`) | Latest LTS | Core runtime environment |
| **Web Framework** | Express.js | `^5.2.1` | HTTP routing & middleware pipeline |
| **Database ODM** | Mongoose / MongoDB Atlas | `^9.9.2` | Multi-connection document modeling |
| **Security** | Helmet, CORS, Express-Rate-Limit | `^8.3.0`, `^2.8.6`, `^8.6.2` | HTTP header security, CORS & rate control |
| **Data Validation** | Zod | `^4.4.3` | Strict runtime request schema validation |
| **Authentication** | JSON Web Tokens (`jsonwebtoken`) | `^9.0.3` | Dual-token authentication (Access & Refresh) |
| **Password Security** | BcryptJS | `^3.0.3` | Salted password hashing (Cost Factor 12) |
| **Logging** | Winston | `^3.19.0` | Centralized structured JSON logger |
| **Caching / Queue** | ioredis / BullMQ | `^6.0.0`, `^6.1.0` | Redis caching & async job infrastructure |
| **Payment Gateway** | Stripe SDK | `^22.5.0` | Billing & subscription tier management |
| **Email Service** | Nodemailer | `^9.0.5` | System emails & transactional notifications |
| **Media Storage** | Cloudinary & Multer | `^2.10.0`, `^2.2.0` | Document & image storage pipelines |

---

## 4. Completed Modules & Implementation Details

All modules follow a strict, clean Domain-Driven Design:  
`controllers/` &rarr; `services/` &rarr; `models/` &rarr; `validators/` &rarr; `routes/`.

```
backend/src/modules/
├── admin/          # Super Admin Portal (Tenant management & system metrics)
├── attendance/     # Workforce Attendance, check-in/out, status logging
├── auth/           # Dual-token Auth, Session Hashing, Password Reset
├── chats/          # Internal Organization Messaging REST API
├── crm/            # Customer records, Sales Pipeline, Deal stages & Follow-ups
├── departments/    # Organizational Structure & Department trees
├── designations/   # Job titles, seniority levels & role definitions
├── employees/      # Complete HRM directory, personal files & employment lifecycle
├── finance/        # Income/Expense tracking, Chart of accounts, Financial records
├── inventory/      # Categories, Warehouses, Suppliers, Stock, Orders & Movements
├── leaves/         # Leave balances, Application requests & Approval workflows
├── notifications/  # System & User Notification center (In-App REST)
├── payroll/        # Salary structures, Allowances, Deductions & Net calculations
├── projects/       # Projects lifecycle, budgets, assignees & milestones
├── recruitment/    # ATS: Job Openings, Candidates, Applications & Interviews
├── reports/        # Analytical aggregations across 8 operational domains
├── subscriptions/  # Subscription plans, Tenant current plan & Billing history
├── tasks/          # Task boards, assignees, priorities & tracking
├── tenant/         # Tenant registration, isolation & rollback mechanisms
└── users/          # Tenant user administration & access assignment
```

### Detailed Breakdown of Implemented Features:

#### 1. Tenant Lifecycle & Auto-Provisioning (`modules/tenant`)
- **Self-Service Registration:** Creates central tenant record, provisions dedicated tenant MongoDB database, initializes the `company_owner` account, and returns activation details.
- **Rollback Resilience:** Automatically rolls back and purges metadata if database initialization encounters errors.
- **Resolver Middleware:** Validates active subscription status and attaches `req.tenant` and `req.tenantConnection` to the request lifecycle.

#### 2. Authentication & Session Management (`modules/auth`)
- **Dual-Token System:** 15-minute Access Token + 7-day Refresh Token.
- **Hashed Session Persistence:** Refresh tokens are hashed via SHA-256 before storage in `RefreshSession` collection to defend against database leaks.
- **MongoDB TTL Index:** Automatic expiration and garbage collection of stale sessions.
- **Password Reset:** Cryptographically secure reset tokens with expiry validation.
- **Required MFA:** Company owners and platform super admins must enroll an authenticator app and verify a time-based code before receiving normal access or refresh tokens. MFA secrets are AES-256-GCM encrypted, codes are replay-protected, and recovery codes are stored as hashes and consumed once.

#### 3. Platform Super Admin Portal (`modules/admin`)
- **Admin Authentication:** Platform-level super admin authentication and dedicated session control.
- **Tenant Governance:** View all tenants, query tenant metadata, update tenant status (`pending`, `active`, `suspended`, `deleted`), and upgrade/downgrade plans.
- **System Dashboard Metrics:** Global tenant count, active tenant metrics, plan distribution metrics.

#### 4. Human Resource Management (HRM)
- **Departments (`modules/departments`):** Department directory, manager assignment, and active status tracking.
- **Designations (`modules/designations`):** Job title hierarchy, pay grade mapping, and role definitions.
- **Employees (`modules/employees`):** Comprehensive employee profiles, emergency contacts, identity documents, joining dates, and employment status.
- **Attendance (`modules/attendance`):** Daily check-ins, check-outs, work hour calculations, and status records (`present`, `absent`, `half_day`, `leave`).
- **Leave Management (`modules/leaves`):** Leave policies, employee leave balances, leave applications, manager approvals, and status transitions.
- **Payroll (`modules/payroll`):** Salary breakdowns (basic pay, allowances, deductions, taxes, net salary), payroll run generation, and payment status updates.

#### 5. Project & Task Tracking (`modules/projects`, `modules/tasks`)
- **Projects:** Project portfolios, budget allocation, start/deadline dates, manager assignments, and project statuses (`planning`, `in_progress`, `completed`, `on_hold`).
- **Tasks:** Granular task boards, project linkage, priority levels (`low`, `medium`, `high`, `urgent`), assignees, and real-time task progress statuses (`todo`, `in_progress`, `review`, `completed`).

#### 6. Multi-Warehouse & Inventory Management (`modules/inventory`)
*(Comprehensive 120-file supply chain management suite)*
- **Categories:** Hierarchical classification of products and goods.
- **Warehouses:** Multi-warehouse locations, warehouse managers, and capacity tracking.
- **Suppliers:** Supplier contact records, terms, and purchase histories.
- **Products:** SKU generation, barcodes, unit pricing, cost tracking, and reorder thresholds.
- **Stock Management:** Real-time stock on hand, reserved stock, and available stock per warehouse.
- **Stock Movements:** Audit-compliant stock ledger recording movements (`IN`, `OUT`, `TRANSFER`, `ADJUSTMENT`) with user audit stamps.
- **Purchase Orders & Line Items:** Multi-item purchase order generation, supplier linkage, cost totals, and status pipelines (`draft`, `ordered`, `received`, `cancelled`).

#### 7. Customer Relationship Management - CRM (`modules/crm`)
- **Customers:** Customer records, contact details, organization type, and interaction histories.
- **Deals & Pipeline:** Deal value, expected close date, deal pipeline stages (`lead`, `qualified`, `proposal`, `negotiation`, `won`, `lost`).
- **Follow-ups:** Scheduled customer meetings, calls, notes, and completion tracking.

#### 8. Financial Management (`modules/finance`)
- **Transactions:** Dual-entry financial logging for income, expenses, and internal transfers.
- **Category & Account Linking:** Account categories, payment methods, transaction references, and status verification.

#### 9. Applicant Tracking System - ATS (`modules/recruitment`)
- **Job Openings:** Department-linked openings, job requirements, salary ranges, and opening statuses.
- **Candidates:** Candidate profiles, contact data, resumes, and source tracking.
- **Applications:** Application review pipeline (`applied`, `screening`, `interview`, `offered`, `hired`, `rejected`).
- **Interviews:** Interview scheduling, round numbering, interviewer assignment, ratings, and interview feedback.

#### 10. In-App Notifications & Internal Messaging (REST API)
- **Notifications (`modules/notifications`):** User inbox, notification type categorization, read/unread states, and deletion.
- **Internal Chats (`modules/chats`):** One-on-one and group conversation creation, message persistence, message history pagination, and read receipts.

#### 11. Cross-Domain Analytical Reports (`modules/reports`)
- Dedicated aggregation services delivering summary metrics across 8 core operational areas:
  - `GET /api/reports/attendance`
  - `GET /api/reports/leave`
  - `GET /api/reports/payroll`
  - `GET /api/reports/employees`
  - `GET /api/reports/projects`
  - `GET /api/reports/finance`
  - `GET /api/reports/inventory`
  - `GET /api/reports/recruitment`

#### 12. Subscriptions & Plan Management (`modules/subscriptions`)
- Tiered feature limits (`free`, `starter`, `professional`, `enterprise`).
- Tenant subscription tier inquiry, tier upgrades, and billing history tracking.

---

## 5. API Endpoint Catalog

Tenant business routes require a bearer token and resolved tenant context. Public tenant/auth flows are `/api/tenant/register`, `/api/auth/login`, `/api/auth/refresh`, `/api/auth/forgot-password`, and `/api/auth/reset-password`; `/api/auth/register` is authenticated and creates a user in an existing tenant. `/api/subscriptions/plans`, `/health`, and `/ready` are public. The Stripe webhook is authenticated by its verified Stripe signature. Admin routes require admin authentication but do not use tenant context.

### 🔐 Authentication & Tenant Setup
| Method | Route | Description |
| :--- | :--- | :--- |
| `POST` | `/api/tenant/register` | Self-service registration & new DB provisioning |
| `POST` | `/api/auth/register` | Create user within existing tenant |
| `POST` | `/api/auth/login` | Authenticate; privileged owners must complete MFA before receiving tokens |
| `POST` | `/api/auth/mfa/enroll/start` | Start owner MFA enrollment using a short-lived setup token |
| `POST` | `/api/auth/mfa/enroll/verify` | Verify enrollment, enable MFA, and issue one-time recovery codes |
| `POST` | `/api/auth/mfa/verify` | Complete owner login with an authenticator or recovery code |
| `POST` | `/api/auth/refresh` | Rotate access token using valid refresh token |
| `POST` | `/api/auth/logout` | Revoke active refresh token session |
| `GET` | `/api/auth/me` | Fetch authenticated user profile |
| `POST` | `/api/auth/forgot-password` | Issue password reset token |
| `POST` | `/api/auth/reset-password` | Set new password with token |
| `POST` | `/api/auth/invite` | Send employee invitation email with role & token (owner/HR) |
| `GET` | `/api/auth/invites` | List pending and active invitations |
| `DELETE` | `/api/auth/invites/:id` | Cancel pending invitation |
| `POST` | `/api/auth/accept-invite` | Public endpoint to accept invite and create user account |

### 🛠️ Platform Super Admin
| Method | Route | Description |
| :--- | :--- | :--- |
| `POST` | `/api/admin/login` | Super admin portal login |
| `POST` | `/api/admin/mfa/enroll/start` | Start super-admin MFA enrollment |
| `POST` | `/api/admin/mfa/enroll/verify` | Enable super-admin MFA and issue recovery codes |
| `POST` | `/api/admin/mfa/verify` | Complete super-admin login with an authenticator or recovery code |
| `GET` | `/api/admin/dashboard` | Global platform metrics |
| `GET` | `/api/admin/tenants` | List all registered tenants |
| `GET` | `/api/admin/tenants/:tenantId` | Fetch individual tenant details |
| `PATCH` | `/api/admin/tenants/:tenantId/status` | Update tenant lifecycle status |
| `PATCH` | `/api/admin/tenants/:tenantId/plan` | Change tenant subscription tier |
| `GET` | `/api/admin/companies`, `/api/admin/companies/:tenantId` | Company aliases for tenant list/detail |
| `PUT` | `/api/admin/companies/:tenantId/activate`, `/api/admin/companies/:tenantId/deactivate` | Activate / suspend a tenant |
| `GET` | `/api/admin/subscriptions`, `/api/admin/payments`, `/api/admin/analytics` | Platform billing records and metrics |
| `GET` / `POST` | `/api/admin/plans` | List / create subscription plans |
| `PUT` | `/api/admin/plans/:id` | Update a subscription plan |
| `GET` | `/api/admin/audit-logs` | Query super admin audit trail with pagination and filters |

### 👥 Users, Departments & Designations
| Method | Route | Description |
| :--- | :--- | :--- |
| `POST` / `GET` | `/api/users` | Create / List tenant users |
| `GET` / `PATCH` / `DELETE`| `/api/users/:id` | Fetch, update, delete user |
| `PATCH` | `/api/users/:id/status` | Toggle user active status |
| `POST` / `GET` | `/api/departments` | Create / List departments |
| `GET` / `PATCH` / `DELETE`| `/api/departments/:id` | Get, update, delete department |
| `POST` / `GET` | `/api/designations` | Create / List designations |
| `GET` / `PATCH` / `DELETE`| `/api/designations/:id` | Get, update, delete designation |

### 👔 Workforce & Payroll (HRM)
| Method | Route | Description |
| :--- | :--- | :--- |
| `POST` / `GET` | `/api/employees` | Create / List employee profiles |
| `GET` / `PATCH` / `PUT` / `DELETE`| `/api/employees/:id` | Get, update, delete employee record |
| `GET` / `PUT` | `/api/employees/me` | View / update authenticated employee's safe profile fields |
| `GET` / `POST` | `/api/employees/:id/documents` | List / upload private employee documents (owner or HR; multipart field `document`; PDF, JPEG, PNG; max 5 MB; Cloudinary required) |
| `POST` / `GET` | `/api/attendance` | Log attendance / List logs |
| `POST` / `PUT` / `GET` | `/api/attendance/check-in`, `/api/attendance/check-out`, `/api/attendance/my` | Employee attendance self-service |
| `GET` | `/api/attendance/report` | HR attendance report |
| `PATCH` / `PUT` | `/api/attendance/:id` | Edit attendance record |
| `POST` / `GET` | `/api/leaves` | Submit leave request / List requests |
| `GET` | `/api/leaves/my` | View authenticated employee's leave requests |
| `PUT` | `/api/leaves/:id/approve`, `/api/leaves/:id/reject` | Approve / reject leave (owner or HR) |
| `PATCH` | `/api/leaves/:id/cancel` | Cancel own pending leave request |
| `DELETE` | `/api/leaves/:id` | Cancel own request (employee) or delete request (owner or HR) |
| `POST` / `GET` | `/api/payroll` | Generate payroll / List payrolls |
| `PATCH` | `/api/payroll/:id/status` | Update payment status |

### 💼 Projects & Tasks
| Method | Route | Description |
| :--- | :--- | :--- |
| `POST` / `GET` | `/api/projects` | Create / List projects |
| `GET` / `PATCH` / `PUT` / `DELETE`| `/api/projects/:id` | Get, update, delete project |
| `PATCH` | `/api/projects/:id/status`| Update project lifecycle status |
| `GET` | `/api/projects/:id/tasks` | List project tasks |
| `GET` / `POST` | `/api/projects/:id/team` | View / add project team members |
| `GET` / `POST` | `/api/projects/:id/milestones` | List / add project milestones |
| `POST` / `GET` | `/api/tasks` | Create / List tasks |
| `GET` / `PATCH` / `PUT` / `DELETE`| `/api/tasks/:id` | Get, update, delete task |
| `PATCH` / `PUT` | `/api/tasks/:id/status` | Update task progress; assignee, project manager, or owner |
| `POST` | `/api/tasks/:id/comments`, `/api/tasks/:id/time-log` | Add a comment / log time (updates cumulative hours & logs history) |
| `GET` | `/api/tasks/:id/time-logs` | View full history of individual time logs on a task |

### 📦 Multi-Warehouse & Inventory
| Method | Route | Description |
| :--- | :--- | :--- |
| `POST` / `GET` | `/api/inventory/categories` | Manage product categories |
| `POST` / `GET` | `/api/inventory/warehouses` | Manage physical warehouses |
| `POST` / `GET` | `/api/inventory/suppliers` | Manage supplier directory |
| `POST` / `GET` | `/api/inventory/products` | Manage item master & SKUs |
| `POST` / `GET` | `/api/inventory/stocks` | Track stock levels per warehouse |
| `PATCH` | `/api/inventory/stocks/:id/reserved-quantity` | Update reserved inventory |
| `POST` / `GET` | `/api/inventory/stock-movements` | Log stock movements (IN/OUT/TRANSFER) |
| `POST` / `GET` | `/api/inventory/purchase-orders` | Manage purchase orders & statuses |
| `POST` / `GET` | `/api/inventory/purchase-order-items`| Line-item details on purchase orders |
| `POST` / `GET` | `/api/inventory/purchase-orders/:id/attachments` | Upload / retrieve purchase order attachments (PDF, PNG, JPG) |

### 🤝 CRM & Finance
| Method | Route | Description |
| :--- | :--- | :--- |
| `POST` / `GET` | `/api/crm/customers` | Manage customer records |
| `POST` / `GET` | `/api/crm/deals` | Track pipeline deals & deal stages |
| `POST` / `GET` | `/api/crm/follow-ups` | Schedule customer follow-ups |
| `POST` / `GET` | `/api/finance` | Log financial transactions (supports search, filters & pagination) |
| `PATCH` | `/api/finance/:id/status` | Reconcile / update transaction status |
| `POST` / `GET` | `/api/finance/invoices` | Create / list tenant invoices |
| `GET` / `PUT` / `DELETE` | `/api/finance/invoices/:id` | Read, update, or delete an invoice |
| `PUT` | `/api/finance/invoices/:id/send`, `/api/finance/invoices/:id/paid` | Send an invoice by email / mark it paid (no card charge) |
| `POST` / `GET` | `/api/finance/invoices/:id/attachment` | Upload / download invoice attachments |
| `POST` / `GET` | `/api/finance/expenses` | Create / list tenant expenses |
| `GET` / `PUT` / `DELETE` | `/api/finance/expenses/:id` | Read, update, or delete an expense |
| `POST` / `GET` | `/api/finance/expenses/:id/receipt` | Upload / download expense receipts |
| `GET` | `/api/finance/summary`, `/api/finance/reports` | Tenant finance totals and reports |

### 🎯 Recruitment (ATS)
| Method | Route | Description |
| :--- | :--- | :--- |
| `POST` / `GET` | `/api/recruitment/job-openings` | Manage company job vacancies |
| `POST` / `GET` | `/api/recruitment/candidates` | Manage applicant pool |
| `GET` / `PATCH` / `DELETE` | `/api/recruitment/candidates/:id` | Get, update, delete candidate profile |
| `POST` / `GET` | `/api/recruitment/candidates/:id/resume` | Upload / retrieve candidate resumes (PDF, DOC, DOCX) |
| `POST` / `GET` | `/api/recruitment/applications` | Progress candidate applications |
| `POST` / `GET` | `/api/recruitment/interviews` | Schedule and score interviews |

### 💬 Internal Communication, Notifications & Subscriptions
| Method | Route | Description |
| :--- | :--- | :--- |
| `POST` / `GET` | `/api/chats/conversations` | Create / List conversation threads |
| `POST` / `GET` | `/api/chats/conversations/:id/messages` | Send / Retrieve messages |
| `PATCH` | `/api/chats/messages/:id/read` | Mark message as read |
| `POST` / `GET` | `/api/notifications` | Create / List in-app notifications |
| `PATCH` | `/api/notifications/:id/read` | Mark notification as read |
| `GET` | `/api/subscriptions/plans` | List available subscription tiers |
| `GET` | `/api/subscriptions/current` | View tenant subscription |
| `POST` | `/api/subscriptions/checkout-session` | Create a Stripe Checkout session (company owner) |
| `POST` | `/api/subscriptions/cancel` | Schedule Stripe cancellation at period end (company owner) |
| `PATCH` | `/api/subscriptions/current` | Platform-admin subscription override |
| `GET` | `/api/subscriptions/history` | View tenant billing history |
| `POST` | `/api/subscriptions/webhook` | Receive signed Stripe subscription and invoice events |

### AI-assisted ERP

All AI routes below require a tenant-authenticated bearer token. Responses follow the existing `{ success, message, data }` envelope.

| Method | Route | Description | Access |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/ai/chat` | Answer an ERP question from tenant-scoped aggregate metrics | Authenticated tenant user |
| `POST` | `/api/ai/generate-report` | Generate a report for attendance, leave, payroll, employees, projects, finance, inventory, or recruitment | Authenticated; finance reports are owner-only |
| `POST` | `/api/ai/generate-email` | Draft an email from the supplied purpose and key points | Authenticated tenant user |
| `POST` | `/api/ai/screen-resume` | Compare supplied resume text with a job description | Company owner or HR manager; human hiring decision required |
| `GET` | `/api/ai/analytics` | Summarize tenant-scoped aggregate metrics | Company owner, project manager, or HR manager |
| `POST` | `/api/ai/search` | Search tenant-scoped employee codes, projects, tasks, and CRM customers | Authenticated tenant user |

## 5.1 Supplied API Design Audit

The supplied API design describes a target contract; it is not a complete description of the currently implemented routes. The current backend mounts routes under `/api`, not `/v1`. Existing `/api` routes remain unchanged to avoid breaking clients. Successful responses use `{ success, message, data }`; paginated results generally include pagination inside `data`, rather than as a top-level field. Errors use `code` and `errors`, rather than `error` and `details`. Dates are serialized as JSON timestamps, but a uniform ISO 8601 contract is not enforced across every module.

| Documented area | Current implementation | Remaining gap |
| :--- | :--- | :--- |
| Authentication | Public company registration is `POST /api/tenant/register`. `POST /api/auth/register` is authenticated and creates a user inside an existing tenant. Login, logout, refresh, forgot/reset password, and `/me` are present. | The document's unauthenticated `/auth/register` contract and `POST /auth/invite` are not implemented as specified. Define invite delivery, role assignment, and token lifecycle before adding it. |
| Employees | Tenant-scoped employee CRUD, safe `/me` routes, and private Cloudinary document routes are present. | Employee listing still lacks documented search/filter/pagination. Cloudinary credentials and actual uploads need external verification. |
| Attendance | Tenant-scoped attendance CRUD/list, employee check-in/check-out and own-record routes, and HR attendance report are present. | Verify date-range edge cases and all route role combinations. |
| Leaves | Tenant-scoped leave CRUD, `/my`, approve/reject aliases, and employee-owned cancellation are present. | Leave-list pagination and broad route-level coverage remain. |
| Projects | Project CRUD, nested task/team/milestone routes, team membership, and milestones are present; project creation enforces the plan limit. | Verify role combinations against frontend use cases. |
| Tasks | Task CRUD, comments, time logging, and assignee status updates are present. | Time logging currently updates cumulative hours; it does not keep separate per-entry history. |
| Finance | Tenant-scoped transactions, invoices, expenses, send/mark-paid actions, summaries, and reports are present. | Invoice email and finance routes need SMTP configuration and broader route-level checks. Stripe billing invoices remain separate platform records. |
| AI | All six documented AI routes are implemented under `/api/ai`, with tenant context, validation, role checks, and aggregate-only ERP metrics for chat/reports/analytics. | Configure `GEMINI_API_KEY` (and optional `GEMINI_MODEL`). Resume text and job descriptions are sent to Gemini when screening is requested. Confirm organizational privacy/retention requirements before sending candidate data. Search currently supports tenant-scoped employee codes, project names, task titles, and customer names/company names. |
| Super admin | Admin login/dashboard, tenants/company aliases, subscription/payment listings, billing analytics, and plan list/create/update are present. | Verify administrative actions and pagination/filtering at route level; audit logging is not established for changes. |

The current route catalog above reflects implemented APIs, not all endpoints proposed in the supplied design. Additional implemented modules not listed in that design include payroll, CRM, inventory, recruitment, notifications, and chat.

### Remaining API work, in priority order

1. Add the documented authenticated employee invitation flow; define token expiry, duplicate-invite behavior, email, and role assignment.
2. Add employee/leave listing search, filters, and pagination, then extend route tests across every protected module for tenant isolation, role restrictions, validation, and response behavior.
3. Configure Cloudinary and verify private uploads/downloads with a dedicated test account. Configure OpenAI and verify provider behavior; confirm policy before sending resumes/job descriptions to OpenAI.
4. Configure SMTP and verify invoice delivery. Add audit logging and define invoice/expense retention requirements.
5. Preserve the existing `/api` routes and response envelope. `/v1` and top-level pagination/error-format changes were not introduced to avoid breaking clients; plan them as a separate migration if required.

---

## 6. Project Roadmap & Next Steps

With the core business logic and REST layer completed, the following roadmap outlines the execution plan for upcoming phases:

```
+-----------------------------------------------------------------------------------+
|                            PHASED ROADMAP OVERVIEW                                |
+-----------------------------------------------------------------------------------+
|  PHASE 1: Background Jobs & Queues (BullMQ + Redis)                              |
|  PHASE 2: Media Storage & Upload Pipelines (Multer + Cloudinary)                 |
|  PHASE 3: Stripe Billing Webhooks & Lifecycle Automation (Implemented)          |
|  PHASE 4: AI Intelligent ERP Engine (OpenAI Integration)                         |
|  PHASE 5: Automated Testing Suite (Jest / Supertest / Vitest)                    |
|  PHASE 6: Frontend Application Development (MERN SPA / Next.js)                  |
|  PHASE 7: DevOps, Containerization & Production Deployment                       |
+-----------------------------------------------------------------------------------+
```

### 🔹 Next Step 1: BullMQ Background Queue & Worker Processors
- Complete and configure the worker files in `backend/src/jobs/`:
  - `payrollJob.js`: Recurring end-of-month automatic payroll calculations and payslip generation.
  - `subscriptionJob.js`: Nightly subscription status reconciliation, expiration checks, and grace period notifications.
  - `notificationsJob.js`: Batch email dispatches and scheduled reminders via Nodemailer.
  - `aiAnalyticsJob.js`: Off-peak aggregation of historical tenant data for AI summaries.
- Connect BullMQ workers with the Redis instance (`REDIS_URL` / Upstash).

### 🔹 Next Step 2: Media Storage & File Upload Pipelines
- Employee document list/upload routes use memory-limited Multer uploads and private authenticated Cloudinary files, with short-lived signed download URLs. Set the Cloudinary environment variables and verify them with a dedicated test account.
- Candidate resume parsing/storage, purchase-order attachments, and invoice/payment-receipt uploads are still not implemented.

### 🔹 Next Step 3: Stripe Webhook Listener & Automated Billing
- Checkout sessions use server-side plan prices (USD; `price` is stored in dollars) and tenant metadata.
- The raw-body webhook verifies Stripe signatures and synchronizes checkout, subscription updates/cancellations, and successful/failed invoices.
- Stripe invoice records and webhook event receipts are stored in the platform database; duplicate event delivery is handled idempotently.
- Employee and project creation enforce the selected plan's `maxEmployees` and `maxProjects` limits. A null limit means unlimited; plans must be configured in the platform database before tenant writes can use their limits.
- Tenant business APIs require an active/trialing subscription, except free tenants without a subscription record. Past-due subscriptions retain access for 3 days from the first past-due event; after that, and after cancellation/expiry, access is billing-only. A cancellation scheduled at period end remains active through that date. Login, account recovery, subscription/billing routes, and super-admin requests remain available.
- Stripe test checkout and signed webhook activation/payment persistence have been verified in test mode. Payment failure, scheduled cancellation, and cancellation completion are covered by automated webhook lifecycle tests.
- Billing email notices are sent when SMTP is configured; tenant owners still receive in-app notices when SMTP is unavailable.

### 🔹 Next Step 4: Intelligent AI ERP Assistant (`modules/ai`)
- The six documented AI routes are implemented under `/api/ai`. Configure `GEMINI_API_KEY` and optionally `GEMINI_MODEL` to enable provider requests. Without a key, endpoints return an explicit `503 AI_NOT_CONFIGURED`.
- AI chat, reports, and analytics send only tenant-scoped aggregate ERP counts/statuses; finance reports are restricted to company owners. Resume screening sends the submitted resume text and job description to OpenAI and is limited to owners/HR managers; a human must make hiring decisions.
- The search endpoint currently matches employee codes, project names, task titles, and CRM customer/company names. It does not search file contents or every ERP module.

### 🔹 Next Step 5: Automated Test Suite (Unit & Integration)
- The current `node --test` suite covers chat, notifications, subscription lifecycle, plan-limit enforcement, JWT authentication, RBAC decisions, invalid employee IDs, and HTTP-level tenant-scoped employee access through the real tenant resolver with isolated connection fixtures.
- Still expand route-level integration coverage for tenant creation, authentication, and multi-tenant database isolation.
- `tests/securityMongoIntegration.test.js` adds an opt-in real MongoDB tenant-isolation test. Set `MONGODB_TEST_URI` to a local-only database URI whose database name includes `test` (for example, `mongodb://127.0.0.1:27017/erp_test`) to run it; the test skips when unset and rejects non-local hosts.

### 🔹 Next Step 6: Frontend Web Application (`frontend/`)
- Initialize a modern React / Next.js SPA:
  - **UI Stack:** Vite, React 19 / Next.js 15, Tailwind CSS, Shadcn UI / Radix UI.
  - **State Management & Data Fetching:** TanStack Query (React Query) for server state caching and optimistic updates, Zustand / Redux Toolkit for client authentication state.
  - **Portals:**
    1. **Super Admin Dashboard:** Tenant metrics, status toggling, and global subscription oversight.
    2. **Tenant Owner / HR Manager Portal:** Employee onboarding, attendance, payroll, leave approvals, recruitment.
    3. **Operations & Warehouse Portal:** Multi-warehouse inventory, stock transfers, purchase orders.
    4. **Sales & CRM Board:** Kanban deal pipeline, customer cards, follow-up calendar.
    5. **Employee Self-Service (ESS):** Personal clock-in, leave application, payslip downloads.

### 🔹 Next Step 7: Containerization & CI/CD (`docker-compose.yml`)
- `backend/Dockerfile` builds a non-root Node.js 22 image and checks `/ready`; provide environment variables through the deployment platform, never bake `.env` into the image.
- Configure deployment-specific MongoDB, Redis, TLS certificates, CORS, secrets, and health monitoring before release. Compose and generic Nginx TLS configuration are provided; no cloud resources or deployment are provisioned.
- CI runs backend tests, frontend build and Cypress workflows, and high-severity dependency audits. A production deployment pipeline still requires selecting and configuring a target platform.

### 🔹 Production Readiness: Logging, Backups & Operations
- Winston structured logs are used for platform/tenant database lifecycle and server lifecycle messages. Configure the hosting platform to collect, retain, and alert on these JSON logs; do not log access tokens, passwords, webhook signatures, or payment details.
- `/health` is a liveness endpoint; `/ready` returns `503` until the platform MongoDB connection is ready. API and worker processes handle `SIGINT`/`SIGTERM`; the API image uses `/ready` for its health check.
- Optional daily Cloudflare R2 backups stream platform and tenant collections through gzip and AES-256-GCM client-side encryption. Configure the `backups` Compose profile, R2 secrets, a separately stored `BACKUP_ENCRYPTION_KEY`, and an R2 lifecycle rule. Test recovery into fresh isolated databases before production use; retain Atlas backups/PITR as an independent recovery layer.
- Configure and test an SMTP provider using `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM_EMAIL`. SMTP is optional locally; billing in-app notifications remain enabled when email is not configured.

---

## 7. Environment Variables Guide (`backend/.env`)

Ensure the following variables are defined in `backend/.env`:

```env
# Server Configuration
NODE_ENV=development
PORT=8080
CLIENT_URL=http://localhost:5173

# Central Database (Platform MongoDB)
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/platform_db?retryWrites=true&w=majority

# JWT Secrets
JWT_ACCESS_SECRET=your_super_secret_access_key_min_32_characters
JWT_REFRESH_SECRET=your_super_secret_refresh_key_min_32_characters

# MFA secret encryption key: generate 32 random bytes and encode as 64 hex characters.
# Keep this stable and store it separately from database backups; losing it prevents MFA decryption.
MFA_ENCRYPTION_KEY=<64-hex-character-key>

# Redis Configuration (Upstash / Local Redis)
REDIS_URL=rediss://default:<password>@<host>.upstash.io:6379
UPSTASH_REDIS_REST_URL=https://<host>.upstash.io
UPSTASH_REDIS_REST_TOKEN=your_upstash_token

# Stripe Payments
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_CHECKOUT_SUCCESS_URL=http://localhost:5173/billing/success?session_id={CHECKOUT_SESSION_ID}
STRIPE_CHECKOUT_CANCEL_URL=http://localhost:5173/billing/cancel

# SMTP for billing notices (optional)
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=your_smtp_username
SMTP_PASSWORD=your_smtp_password
SMTP_FROM_EMAIL=billing@example.com

# Cloudinary Media Storage
CLOUDINARY_CLOUD_NAME=your_cloudinary_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

# AI Analytics
GEMINI_API_KEY=...
GEMINI_MODEL=gemini-3.5-flash-lite

# Logging
LOG_LEVEL=info
```

---

## 8. Quick Start / Local Development

1. **Clone & Install Dependencies:**
   ```bash
   cd backend
   npm install
   ```

2. **Configure Environment:**
   ```bash
   cp .env.example .env
   # Populate .env with your MongoDB Atlas URI, Redis URL, and JWT secrets
   ```

3. **Start the Development Server:**
   ```bash
   npm run dev
   ```

4. **Verify Health:**
   ```bash
   curl http://localhost:8080/health
   # Expected response:
   # {"success":true,"message":"Multi-Tenant SaaS ERP API is running","environment":"development"}
   ```
