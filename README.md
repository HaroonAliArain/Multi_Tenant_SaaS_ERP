# Multi-Tenant SaaS ERP System (Backend Architecture & Comprehensive Project Report)

> **Enterprise-Grade Multi-Tenant Cloud ERP Backend**  
> Built with Node.js, Express.js (v5), MongoDB, and Redis. Features a **Database-per-Tenant** isolation strategy, dynamic Mongoose connection caching, granular Role-Based Access Control (RBAC), and 19 domain-driven ERP business modules.

---

## 1. Executive Summary & Project Status

### Current Project Stage: Stage D — Production Readiness

The core ERP backend and React frontend are implemented. Stages A–C (plan gates, AI/billing polish, local Docker Redis/TLS/R2 verification) are complete on this machine. Stage D adds ops probes, secrets rotation guidance, smoke checks, and runbooks.

- **Ops probes:** `GET /health`, `GET /ready` (Mongo + Redis when queues enabled), `GET /ops/status` (queue depths; protect with `OPS_STATUS_TOKEN` in production).
- **Monitoring script:** `node scripts/checkOpsHealth.js` (optional webhook alert).
- **Stage D smoke:** `npm --prefix backend run smoke:stageD` (MFA crypto + auth, billing plans/webhook reject, tenant isolation). Requires `SMOKE_*` env vars — no hardcoded passwords.
- **Runbooks:** `docs/RUNBOOK_MONITORING.md`, `docs/RUNBOOK_INCIDENTS.md`, `docs/RUNBOOK_DEPLOY.md`, `docs/SECRETS_ROTATION_CHECKLIST.md`, plus `docs/DEVOPS_BACKUP_DEPLOYMENT.md`.
- **Local Docker stack:** Redis, backend (`:8082`), worker, TLS proxy verified on this PC.
- **Public staging guide:** `docs/RUNBOOK_STAGING_PUBLIC.md` (domain DNS → Let’s Encrypt / Cloudflare Tunnel → Stripe webhook URL). Scripts: `renderStagingNginx.js`, `issueLetsEncryptCert.js`, `printStagingStripeWebhook.js`.
- **Next priorities (optional):** finish live staging cutover with your domain, then Stage E product extras only if desired.

---

## 2. Multi-Tenancy Strategy & Architecture

The platform uses a central platform database plus a separate MongoDB database for each tenant. This provides database-level tenant separation; it does not replace security review, authorization checks, or production validation.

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
2. **Tenant Databases:** Each organization has a dedicated database whose name is stored in the platform tenant record's `databaseName` field. Tenant database names are generated independently; do not derive them from a tenant MongoDB `_id`.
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
| **Frontend** | React, Vite, React Router | React `^19.0.0`, Vite `^6.2.0` | Tenant and platform web application |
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
| **Email Service** | Nodemailer | `^10.6.6` | System emails & transactional notifications |
| **Media Storage** | Cloudinary & Multer | `^2.10.0`, `^2.2.0` | Document & image storage pipelines |
| **Backup Storage** | AWS SDK for S3, Cloudflare R2 | `@aws-sdk/client-s3` | Encrypted object storage compatible backups |
| **Browser Testing** | Cypress | `^16.5.1` | Mocked UI and isolated API-backed browser workflows |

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

All routes except `/health`, `/api/tenant/register`, and `/api/auth/*` (login/register/refresh) require `authMiddleware` and `tenantContextMiddleware`.

### 🔐 Authentication & Tenant Setup
| Method | Route | Description |
| :--- | :--- | :--- |
| `POST` | `/api/tenant/register` | Self-service registration & new DB provisioning |
| `POST` | `/api/auth/register` | Create user within existing tenant |
| `POST` | `/api/auth/login` | Authenticate and obtain JWT access & refresh tokens |
| `POST` | `/api/auth/refresh` | Rotate access token using valid refresh token |
| `POST` | `/api/auth/logout` | Revoke active refresh token session |
| `GET` | `/api/auth/me` | Fetch authenticated user profile |
| `POST` | `/api/auth/forgot-password` | Issue password reset token |
| `POST` | `/api/auth/reset-password` | Set new password with token |

### 🛠️ Platform Super Admin
| Method | Route | Description |
| :--- | :--- | :--- |
| `POST` | `/api/admin/login` | Super admin portal login |
| `GET` | `/api/admin/dashboard` | Global platform metrics |
| `GET` | `/api/admin/tenants` | List all registered tenants |
| `GET` | `/api/admin/tenants/:tenantId` | Fetch individual tenant details |
| `PATCH` | `/api/admin/tenants/:tenantId/status` | Update tenant lifecycle status |
| `PATCH` | `/api/admin/tenants/:tenantId/plan` | Change tenant subscription tier |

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
| `GET` / `PATCH` / `DELETE`| `/api/employees/:id` | Get, update, delete employee record |
| `POST` / `GET` | `/api/attendance` | Log attendance / List logs |
| `PATCH` | `/api/attendance/:id/status` | Update attendance status |
| `POST` / `GET` | `/api/leaves` | Submit leave request / List requests |
| `PATCH` | `/api/leaves/:id/status` | Approve / Reject leave request |
| `POST` / `GET` | `/api/payroll` | Create single payroll / List payrolls |
| `POST` | `/api/payroll/run` | Queue or run bulk monthly payroll for active employees |
| `PATCH` | `/api/payroll/:id/status` | Update payment status |

### 💼 Projects & Tasks
| Method | Route | Description |
| :--- | :--- | :--- |
| `POST` / `GET` | `/api/projects` | Create / List projects |
| `GET` / `PATCH` / `DELETE`| `/api/projects/:id` | Get, update, delete project |
| `PATCH` | `/api/projects/:id/status`| Update project lifecycle status |
| `POST` / `GET` | `/api/tasks` | Create / List tasks |
| `GET` / `PATCH` / `DELETE`| `/api/tasks/:id` | Get, update, delete task |
| `PATCH` | `/api/tasks/:id/status` | Update task progress status |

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

### 🤝 CRM & Finance
| Method | Route | Description |
| :--- | :--- | :--- |
| `POST` / `GET` | `/api/crm/customers` | Manage customer records |
| `POST` / `GET` | `/api/crm/deals` | Track pipeline deals & deal stages |
| `POST` / `GET` | `/api/crm/follow-ups` | Schedule customer follow-ups |
| `POST` / `GET` | `/api/finance` | Log financial transactions |
| `PATCH` | `/api/finance/:id/status` | Reconcile / update transaction status |

### 🎯 Recruitment (ATS)
| Method | Route | Description |
| :--- | :--- | :--- |
| `POST` / `GET` | `/api/recruitment/job-openings` | Manage company job vacancies |
| `POST` / `GET` | `/api/recruitment/candidates` | Manage applicant pool |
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
| `GET` / `PATCH` | `/api/subscriptions/current` | View / update tenant subscription |
| `GET` | `/api/subscriptions/history` | View tenant billing history |
| `GET` / `PATCH` | `/api/tenant/settings` | View / update workspace settings (owner) |

---

## 6. Project Roadmap & Next Steps

Application feature work that could be completed without cloud credentials is largely done. The next phase is staging verification:

1. **Staging deployment validation**
   - Validate `docker-compose.yml`, start the API and worker with `ENABLE_BULLMQ=true` / `ENABLE_BULLMQ_WORKERS=true`, and verify health, restart, and graceful shutdown behavior.
   - Configure secrets through the deployment environment; do not commit credentials.
2. **Cloud backup and recovery verification**
   - Configure a non-production Cloudflare R2 bucket, encryption key custody, and lifecycle retention.
   - Run a real encrypted upload, restore to fresh isolated databases, and compare document counts and indexes.
3. **Browser journey coverage**
   - API-backed Cypress now covers MFA, attendance/leave approval, payroll run + status changes, inventory category creation, reports, project/task creation, and sandbox billing upgrade.
   - Optional expansion: CRM deal pipeline UI, finance invoice send, recruitment ATS, and live Socket.IO chat assertions.
4. **Queue integration**
   - Queue producers exist for payroll (`POST /api/payroll/run`), notification emails (invitations, billing notices, invoice send), and AI analytics cache refresh.
   - The worker service still schedules subscription reconciliation hourly. Payroll is not auto-generated on a timer.
5. **HTTPS and release readiness**
   - Provision the production domain and certificates, then validate Nginx TLS and Socket.IO proxying.
   - Enable required CI checks on the main branch and configure production monitoring and alerting.

Docker/Nginx runtime validation, real R2 uploads, and production deployment have not yet been performed. See [the DevOps and backup guide](./docs/DEVOPS_BACKUP_DEPLOYMENT.md) for configuration and safe verification steps.

---

## 7. Environment Variables Guide (`backend/.env`)

Use [`backend/.env.example`](./backend/.env.example) as the variable reference. The API requires `MONGODB_URI`, `JWT_ACCESS_SECRET`, and `JWT_REFRESH_SECRET`; privileged MFA requires a stable `MFA_ENCRYPTION_KEY`.

Generate a local MFA key with:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Paste the 64-character hex value into `backend/.env` as `MFA_ENCRYPTION_KEY`, then restart the API. If this value is missing or not exactly 64 hex characters, company-owner and super-admin login will fail with `MFA_ENCRYPTION_KEY must be configured as 64 hexadecimal characters`.

The optional backup service requires `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, and a separate 64-character hexadecimal `BACKUP_ENCRYPTION_KEY`. Restores require an explicit `RESTORE_TARGET_MONGODB_URI`; never use a production URI for test restores.

Do not commit real credentials or place them in documentation. Use a secret manager or deployment environment for production values. For automated tests, set MongoDB URIs explicitly to local test-only databases.

### MFA steps for privileged users

Company owners and platform super admins must complete MFA before reaching the dashboard.

**First-time setup (enrollment)**

1. Sign in with email and password.
2. The MFA setup screen appears with a QR code (manual setup key is available as a fallback).
3. Install an authenticator app (Google Authenticator, Microsoft Authenticator, or Authy).
4. In the app, choose Add account / Scan a QR code and scan the on-screen code.
5. Enter the current 6-digit code from the app and click **Verify and enable MFA**.
6. Save the recovery codes shown on the next screen (each can be used once). Click **I have saved these codes** to finish.

**Later logins (challenge)**

1. Sign in with email and password.
2. Open your authenticator app and enter the current 6-digit code, or paste one unused recovery code.
3. Click **Verify and sign in** to open the dashboard.

---

## 8. Quick Start / Local Development

1. **Install dependencies:**
   ```bash
   npm --prefix backend ci
   npm --prefix frontend ci
   ```

2. **Configure the backend:** Copy `backend/.env.example` to `backend/.env`, then set your local MongoDB, Redis, and JWT values. Do not use production database URLs for tests.

3. **Start the API and frontend in separate terminals:**
   ```bash
   npm --prefix backend run dev
   ```
   ```bash
   npm --prefix frontend run dev
   ```

4. **Verify the API:**
   ```bash
   curl http://localhost:8080/health
   # Expected response:
   # {"success":true,"message":"Multi-Tenant SaaS ERP API is running","environment":"development"}
   ```
