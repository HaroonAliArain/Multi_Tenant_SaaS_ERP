import express from "express";

import asyncHandler from "../../../core/utils/asyncHandler.js";
import validateMiddleware from "../../../core/middleware/validateMiddleware.js";
import authMiddleware from "../../../core/middleware/authMiddleware.js";
import tenantContextMiddleware from "../../../core/middleware/tenantContextMiddleware.js";
import tenantRequestMiddleware from "../../../core/middleware/tenantRequestMiddleware.js";
import roleMiddleware from "../../../core/middleware/roleMiddleware.js";
import mfaTokenMiddleware from "../../../core/middleware/mfaTokenMiddleware.js";
import mfaTenantContextMiddleware from "../../../core/middleware/mfaTenantContextMiddleware.js";

import { registerSchema } from "../validators/registerValidator.js";
import { loginSchema } from "../validators/loginValidator.js";
import { refreshTokenSchema } from "../validators/refreshTokenValidator.js";
import { forgotPasswordSchema } from "../validators/forgotPasswordValidator.js";
import { resetPasswordSchema } from "../validators/resetPasswordValidator.js";
import { createInvitationSchema, acceptInvitationSchema } from "../validators/invitationValidator.js";

import registerController from "../controllers/registerController.js";
import loginController from "../controllers/loginController.js";
import meController from "../controllers/meController.js";
import refreshTokenController from "../controllers/refreshTokenController.js";
import logoutController from "../controllers/logoutController.js";
import forgotPasswordController from "../controllers/forgotPasswordController.js";
import resetPasswordController from "../controllers/resetPasswordController.js";
import {
    createInvitationController,
    acceptInvitationController,
    listInvitationsController,
    cancelInvitationController,
} from "../controllers/invitationControllers.js";
import {
    completeTenantEnrollmentController,
    startTenantEnrollmentController,
    verifyTenantMfaController,
} from "../controllers/mfaControllers.js";
import { mfaCodeSchema } from "../validators/mfaCodeValidator.js";

const router = express.Router();

router.post("/register", validateMiddleware(registerSchema), authMiddleware, tenantContextMiddleware, asyncHandler(registerController));
router.post("/login", validateMiddleware(loginSchema), tenantRequestMiddleware, asyncHandler(loginController));
router.post(
    "/mfa/enroll/start",
    mfaTokenMiddleware("setup", "user"),
    mfaTenantContextMiddleware,
    asyncHandler(startTenantEnrollmentController)
);
router.post(
    "/mfa/enroll/verify",
    mfaTokenMiddleware("setup", "user"),
    mfaTenantContextMiddleware,
    validateMiddleware(mfaCodeSchema),
    asyncHandler(completeTenantEnrollmentController)
);
router.post(
    "/mfa/verify",
    mfaTokenMiddleware("verify", "user"),
    mfaTenantContextMiddleware,
    validateMiddleware(mfaCodeSchema),
    asyncHandler(verifyTenantMfaController)
);
router.post("/refresh", validateMiddleware(refreshTokenSchema), asyncHandler(refreshTokenController));
router.post("/logout", authMiddleware, tenantContextMiddleware, validateMiddleware(refreshTokenSchema), asyncHandler(logoutController));
router.get("/me", authMiddleware, tenantContextMiddleware, asyncHandler(meController));

router.post("/forgot-password", validateMiddleware(forgotPasswordSchema), tenantRequestMiddleware, asyncHandler(forgotPasswordController));
router.post("/reset-password", validateMiddleware(resetPasswordSchema), tenantRequestMiddleware, asyncHandler(resetPasswordController));

// Employee Invitation Flow
router.post("/invite", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(createInvitationSchema), asyncHandler(createInvitationController));
router.get("/invites", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), asyncHandler(listInvitationsController));
router.delete("/invites/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), asyncHandler(cancelInvitationController));
router.post("/accept-invite", tenantRequestMiddleware, validateMiddleware(acceptInvitationSchema), asyncHandler(acceptInvitationController));

export default router;
