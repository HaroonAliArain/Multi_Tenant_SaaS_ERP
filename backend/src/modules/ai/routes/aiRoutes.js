import express from "express";
import authMiddleware from "../../../core/middleware/authMiddleware.js";
import tenantContextMiddleware from "../../../core/middleware/tenantContextMiddleware.js";
import roleMiddleware from "../../../core/middleware/roleMiddleware.js";
import validateMiddleware from "../../../core/middleware/validateMiddleware.js";
import asyncHandler from "../../../core/utils/asyncHandler.js";
import requirePlanMin from "../../../core/middleware/planFeatureMiddleware.js";
import {
    analyticsController,
    chatController,
    emailController,
    reportController,
    resumeController,
    searchController,
} from "../controllers/aiControllers.js";
import {
    chatValidator,
    emailValidator,
    reportValidator,
    resumeValidator,
    searchValidator,
} from "../validators/aiRequestValidators.js";

const router = express.Router();
const tenantAuth = [authMiddleware, tenantContextMiddleware, requirePlanMin("enterprise")];

router.post("/chat", ...tenantAuth, validateMiddleware(chatValidator), asyncHandler(chatController));
router.post("/generate-report", ...tenantAuth, validateMiddleware(reportValidator), asyncHandler(reportController));
router.post("/generate-email", ...tenantAuth, validateMiddleware(emailValidator), asyncHandler(emailController));
router.post(
    "/screen-resume",
    ...tenantAuth,
    roleMiddleware("company_owner", "hr_manager"),
    validateMiddleware(resumeValidator),
    asyncHandler(resumeController)
);
router.get(
    "/analytics",
    ...tenantAuth,
    roleMiddleware("company_owner", "project_manager", "hr_manager"),
    asyncHandler(analyticsController)
);
router.post("/search", ...tenantAuth, validateMiddleware(searchValidator), asyncHandler(searchController));

export default router;
