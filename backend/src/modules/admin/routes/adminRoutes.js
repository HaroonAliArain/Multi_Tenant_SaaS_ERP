import express from "express";

import authMiddleware from "../../../core/middleware/authMiddleware.js";
import adminAuthMiddleware from "../../../core/middleware/adminAuthMiddleware.js";
import mfaTokenMiddleware from "../../../core/middleware/mfaTokenMiddleware.js";
import validateMiddleware from "../../../core/middleware/validateMiddleware.js";

import asyncHandler from "../../../core/utils/asyncHandler.js";

import adminLoginController from "../controllers/adminLoginController.js";
import getAdminDashboardController from "../controllers/getAdminDashboardController.js";
import getTenantsController from "../controllers/getTenantsController.js";
import getTenantController from "../controllers/getTenantController.js";
import updateTenantStatusController from "../controllers/updateTenantStatusController.js";
import updateTenantPlanController from "../controllers/updateTenantPlanController.js";
import getAdminAuditLogsController from "../controllers/getAdminAuditLogsController.js";

import adminLoginValidator from "../validators/adminLoginValidator.js";
import updateTenantStatusValidator from "../validators/updateTenantStatusValidator.js";
import updateTenantPlanValidator from "../validators/updateTenantPlanValidator.js";
import {
    listAdminSubscriptionsController, listAdminPaymentsController, adminBillingAnalyticsController,
    listAdminPlansController, createAdminPlanController, updateAdminPlanController,
} from "../controllers/adminBillingControllers.js";
import { createAdminPlanValidator, updateAdminPlanValidator } from "../validators/adminBillingValidators.js";
import createTenantStatusActionController from "../controllers/createTenantStatusActionController.js";
import {
    completeAdminEnrollmentController,
    startAdminEnrollmentController,
    verifyAdminMfaController,
} from "../../auth/controllers/mfaControllers.js";
import { mfaCodeSchema } from "../../auth/validators/mfaCodeValidator.js";

const router = express.Router();

router.post("/login", validateMiddleware(adminLoginValidator), asyncHandler(adminLoginController));
router.post(
    "/mfa/enroll/start",
    mfaTokenMiddleware("setup", "admin"),
    asyncHandler(startAdminEnrollmentController)
);
router.post(
    "/mfa/enroll/verify",
    mfaTokenMiddleware("setup", "admin"),
    validateMiddleware(mfaCodeSchema),
    asyncHandler(completeAdminEnrollmentController)
);
router.post(
    "/mfa/verify",
    mfaTokenMiddleware("verify", "admin"),
    validateMiddleware(mfaCodeSchema),
    asyncHandler(verifyAdminMfaController)
);

router.get("/dashboard", authMiddleware, adminAuthMiddleware, asyncHandler(getAdminDashboardController));
router.get("/tenants", authMiddleware, adminAuthMiddleware, asyncHandler(getTenantsController));
router.get("/tenants/:tenantId", authMiddleware, adminAuthMiddleware, asyncHandler(getTenantController));
router.patch("/tenants/:tenantId/status", authMiddleware, adminAuthMiddleware, validateMiddleware(updateTenantStatusValidator), asyncHandler(updateTenantStatusController));
router.patch("/tenants/:tenantId/plan", authMiddleware, adminAuthMiddleware, validateMiddleware(updateTenantPlanValidator), asyncHandler(updateTenantPlanController));
router.get("/companies", authMiddleware, adminAuthMiddleware, asyncHandler(getTenantsController));
router.get("/companies/:tenantId", authMiddleware, adminAuthMiddleware, asyncHandler(getTenantController));
router.put("/companies/:tenantId/activate", authMiddleware, adminAuthMiddleware, createTenantStatusActionController("active"));
router.put("/companies/:tenantId/deactivate", authMiddleware, adminAuthMiddleware, createTenantStatusActionController("suspended"));
router.get("/subscriptions", authMiddleware, adminAuthMiddleware, listAdminSubscriptionsController);
router.get("/payments", authMiddleware, adminAuthMiddleware, listAdminPaymentsController);
router.get("/analytics", authMiddleware, adminAuthMiddleware, adminBillingAnalyticsController);
router.get("/plans", authMiddleware, adminAuthMiddleware, listAdminPlansController);
router.post("/plans", authMiddleware, adminAuthMiddleware, validateMiddleware(createAdminPlanValidator), createAdminPlanController);
router.patch("/plans/:id", authMiddleware, adminAuthMiddleware, validateMiddleware(updateAdminPlanValidator), updateAdminPlanController);
router.put("/plans/:id", authMiddleware, adminAuthMiddleware, validateMiddleware(updateAdminPlanValidator), updateAdminPlanController);

// Audit Logs
router.get("/audit-logs", authMiddleware, adminAuthMiddleware, asyncHandler(getAdminAuditLogsController));

export default router;
