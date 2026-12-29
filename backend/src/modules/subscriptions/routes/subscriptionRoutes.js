import express from "express";

import authMiddleware from "../../../core/middleware/authMiddleware.js";
import tenantContextMiddleware from "../../../core/middleware/tenantContextMiddleware.js";
import roleMiddleware from "../../../core/middleware/roleMiddleware.js";
import validateMiddleware from "../../../core/middleware/validateMiddleware.js";

import getSubscriptionPlansController from "../controllers/getSubscriptionPlansController.js";
import getCurrentSubscriptionController from "../controllers/getCurrentSubscriptionController.js";
import updateSubscriptionController from "../controllers/updateSubscriptionController.js";
import getSubscriptionHistoryController from "../controllers/getSubscriptionHistoryController.js";
import createCheckoutSessionController from "../controllers/createCheckoutSessionController.js";
import cancelSubscriptionController from "../controllers/cancelSubscriptionController.js";
import sandboxUpgradeController from "../controllers/sandboxUpgradeController.js";

import updateSubscriptionValidator from "../validators/updateSubscriptionValidator.js";
import createCheckoutSessionValidator from "../validators/createCheckoutSessionValidator.js";

import asyncHandler from "../../../core/utils/asyncHandler.js";

const router = express.Router();

router.get("/plans", asyncHandler(getSubscriptionPlansController));
router.get("/current", authMiddleware, tenantContextMiddleware, roleMiddleware("super_admin", "company_owner", "hr_manager"), asyncHandler(getCurrentSubscriptionController));
router.post("/checkout-session", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner"), validateMiddleware(createCheckoutSessionValidator), asyncHandler(createCheckoutSessionController));
router.post("/sandbox-upgrade", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "super_admin"), asyncHandler(sandboxUpgradeController));
router.post("/cancel", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner"), asyncHandler(cancelSubscriptionController));
router.patch("/current", authMiddleware, tenantContextMiddleware, roleMiddleware("super_admin", "company_owner"), validateMiddleware(updateSubscriptionValidator), asyncHandler(updateSubscriptionController));
router.get("/history", authMiddleware, tenantContextMiddleware, roleMiddleware("super_admin", "company_owner", "hr_manager"), asyncHandler(getSubscriptionHistoryController));

export default router;
