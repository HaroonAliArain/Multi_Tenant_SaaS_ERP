import express from "express";
import cors from "cors";
import helmet from "helmet";

import env from "./config/env.js";

import authRoutes from "./modules/auth/routes/authRoutes.js";
import tenantRoutes from "./modules/tenant/routes/tenantRoutes.js";
import userRoutes from "./modules/users/routes/userRoutes.js";
import departmentRoutes from "./modules/departments/routes/departmentRoutes.js";
import designationRoutes from "./modules/designations/routes/designationRoutes.js";
import employeeRoutes from "./modules/employees/routes/employeeRoutes.js";
import attendanceRoutes from "./modules/attendance/routes/attendanceRoutes.js";
import leaveRoutes from "./modules/leaves/routes/leaveRoutes.js";
import payrollRoutes from "./modules/payroll/routes/payrollRoutes.js";
import projectRoutes from "./modules/projects/routes/projectRoutes.js";
import taskRoutes from "./modules/tasks/routes/taskRoutes.js";
import financeRoutes from "./modules/finance/routes/financeRoutes.js";
import crmRoutes from "./modules/crm/routes/crmRoutes.js";
import inventoryRoutes from "./modules/inventory/routes/inventoryRoutes.js";
import recruitmentRoutes from "./modules/recruitment/routes/recruitmentRoutes.js";
import notificationRoutes from "./modules/notifications/routes/notificationRoutes.js";
import reportRoutes from "./modules/reports/routes/reportRoutes.js";
import adminRoutes from "./modules/admin/routes/adminRoutes.js";
import subscriptionRoutes from "./modules/subscriptions/routes/subscriptionRoutes.js";
import stripeWebhookController from "./modules/subscriptions/webhooks/stripeWebhookController.js";
import chatRoutes from "./modules/chats/routes/chatRoutes.js";
import aiRoutes from "./modules/ai/routes/aiRoutes.js";


import rateLimitMiddleware from "./core/middleware/rateLimitMiddleware.js";
import errorMiddleware from "./core/middleware/errorMiddleware.js";
import asyncHandler from "./core/utils/asyncHandler.js";
import { getOpsStatus, getReadiness } from "./core/services/opsHealthService.js";
import AppError from "./core/errors/appError.js";

const app = express();
if (env.nodeEnv === "production") {
    app.set("trust proxy", 1);
}

app.use(helmet());             // Security middleware
app.use(                       // CORS configuration
    cors({
        origin: env.clientUrl,
        credentials: true,
    })
);

app.post(
    "/api/subscriptions/webhook",
    express.raw({ type: "application/json" }),
    asyncHandler(stripeWebhookController)
);

app.use(express.json({ limit: "10mb", }));                        // Parse JSON request bodies
app.use(express.urlencoded({ extended: true, limit: "10mb", }));     // Parse URL-encoded request bodies
app.use(rateLimitMiddleware);

app.get("/health", (req, res) => {          // Health check endpoint
    res.status(200).json({
        success: true,
        message: "Multi-Tenant SaaS ERP API is running",
        environment: env.nodeEnv,
    });
});

app.get("/ready", asyncHandler(async (req, res) => {
    const readiness = await getReadiness();
    res.status(readiness.ready ? 200 : 503).json({
        success: readiness.ready,
        message: readiness.message,
        mongo: readiness.mongo,
        redis: readiness.redis,
        degraded: readiness.degraded,
    });
}));

app.get("/ops/status", asyncHandler(async (req, res) => {
    const configuredToken = env.opsStatusToken;
    if (configuredToken) {
        const provided = req.get("x-ops-token") || "";
        if (provided !== configuredToken) {
            throw new AppError("Ops status token required", 401, "UNAUTHORIZED");
        }
    } else if (env.nodeEnv === "production") {
        throw new AppError(
            "OPS_STATUS_TOKEN must be configured in production to view ops status",
            503,
            "OPS_STATUS_LOCKED"
        );
    }

    const status = await getOpsStatus();
    res.status(status.ready ? 200 : 503).json({
        success: status.ready,
        data: status,
    });
}));

app.use("/api/auth", authRoutes);                  // Authentication routes
app.use("/api/tenant", tenantRoutes);              // Tenant management routes
app.use("/api/users", userRoutes);                 // User management routes
app.use("/api/departments", departmentRoutes);     // Department management routes
app.use("/api/designations", designationRoutes);   // Designation management routes
app.use("/api/employees", employeeRoutes);         // Employee management routes
app.use("/api/attendance", attendanceRoutes);      // Attendance management routes
app.use("/api/leaves", leaveRoutes);               // Leave management routes
app.use("/api/payroll", payrollRoutes);            // Payroll management routes
app.use("/api/projects", projectRoutes);           // Project routes
app.use("/api/tasks", taskRoutes);                 // Task routes
app.use("/api/finance", financeRoutes);            // Finance management routes
app.use("/api/crm", crmRoutes);                    // CRM management routes
app.use("/api/inventory", inventoryRoutes);        // Inventory management routes
app.use("/api/recruitment", recruitmentRoutes);    // Recruitment management routes
app.use("/api/notifications", notificationRoutes); // Notification manageent routes
app.use("/api/reports", reportRoutes);             // Report routes
app.use("/api/admin", adminRoutes);                // Admin routes
app.use("/api/subscriptions", subscriptionRoutes); // Subscription routes
app.use("/api/chats", chatRoutes);                 // Chat routes
app.use("/api/ai", aiRoutes);                      // AI-assisted ERP routes


app.use((req, res) => {                     // 404 route handler
    res.status(404).json({
        success: false,
        message: `Route not found: ${req.method} ${req.originalUrl}`,
        code: "ROUTE_NOT_FOUND",
    });
});

app.use(errorMiddleware);                   // Global error handler

export default app;