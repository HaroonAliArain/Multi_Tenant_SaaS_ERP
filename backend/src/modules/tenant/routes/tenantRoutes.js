import express from "express";

import registerTenantController from "../controllers/registerTenantController.js";
import registerTenantValidator from "../validators/registerTenantValidator.js";
import {
    getWorkspaceSettingsController,
    updateWorkspaceSettingsController,
} from "../controllers/workspaceSettingsControllers.js";
import workspaceSettingsValidator from "../validators/workspaceSettingsValidator.js";

import authMiddleware from "../../../core/middleware/authMiddleware.js";
import tenantContextMiddleware from "../../../core/middleware/tenantContextMiddleware.js";
import roleMiddleware from "../../../core/middleware/roleMiddleware.js";
import validateMiddleware from "../../../core/middleware/validateMiddleware.js";
import asyncHandler from "../../../core/utils/asyncHandler.js";

const router = express.Router();

// Register a new tenant and create its company owner.
router.post("/register", validateMiddleware(registerTenantValidator), asyncHandler(registerTenantController));

router.get(
    "/settings",
    authMiddleware,
    tenantContextMiddleware,
    roleMiddleware("company_owner"),
    asyncHandler(getWorkspaceSettingsController)
);

router.patch(
    "/settings",
    authMiddleware,
    tenantContextMiddleware,
    roleMiddleware("company_owner"),
    validateMiddleware(workspaceSettingsValidator),
    asyncHandler(updateWorkspaceSettingsController)
);

export default router;