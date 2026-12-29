import express from "express";

import authMiddleware from "../../../core/middleware/authMiddleware.js";
import tenantContextMiddleware from "../../../core/middleware/tenantContextMiddleware.js";
import roleMiddleware from "../../../core/middleware/roleMiddleware.js";
import validateMiddleware from "../../../core/middleware/validateMiddleware.js";

import createLeaveController from "../controllers/createLeaveController.js";
import getLeavesController from "../controllers/getLeavesController.js";
import getMyLeavesController from "../controllers/getMyLeavesController.js";
import getLeaveController from "../controllers/getLeaveController.js";
import updateLeaveController from "../controllers/updateLeaveController.js";
import updateLeaveStatusController from "../controllers/updateLeaveStatusController.js";
import deleteLeaveController from "../controllers/deleteLeaveController.js";
import cancelLeaveController from "../controllers/cancelLeaveController.js";
import { approveLeaveController, rejectLeaveController } from "../controllers/leaveDecisionController.js";

import createLeaveValidator from "../validators/createLeaveValidator.js";
import updateLeaveValidator from "../validators/updateLeaveValidator.js";
import updateLeaveStatusValidator from "../validators/updateLeaveStatusValidator.js";
import leaveDecisionValidator from "../validators/leaveDecisionValidator.js";

const router = express.Router();

router.get("/my", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager", "project_manager", "employee"), getMyLeavesController);
router.patch("/:id/approve", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(leaveDecisionValidator), approveLeaveController);
router.patch("/:id/reject", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(leaveDecisionValidator), rejectLeaveController);
router.put("/:id/approve", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(leaveDecisionValidator), approveLeaveController);
router.put("/:id/reject", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(leaveDecisionValidator), rejectLeaveController);
router.patch("/:id/cancel", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager", "employee"), cancelLeaveController);

router.post("/", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager", "employee"), validateMiddleware(createLeaveValidator), createLeaveController);
router.get("/", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager", "project_manager", "employee"), getLeavesController);
router.get("/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager", "project_manager", "employee"), getLeaveController);
router.patch("/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager", "employee"), validateMiddleware(updateLeaveValidator), updateLeaveController);
router.patch("/:id/status", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateLeaveStatusValidator), updateLeaveStatusController);
router.delete(
    "/:id",
    authMiddleware,
    tenantContextMiddleware,
    roleMiddleware("company_owner", "hr_manager", "employee"),
    async (req, res, next) => {
        if (req.user.role === "employee") {
            return cancelLeaveController(req, res, next);
        }
        return deleteLeaveController(req, res, next);
    }
);

export default router;