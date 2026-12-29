import express from "express";

import authMiddleware from "../../../core/middleware/authMiddleware.js";
import tenantContextMiddleware from "../../../core/middleware/tenantContextMiddleware.js";
import roleMiddleware from "../../../core/middleware/roleMiddleware.js";
import validateMiddleware from "../../../core/middleware/validateMiddleware.js";

import createAttendanceController from "../controllers/createAttendanceController.js";
import getAttendancesController from "../controllers/getAttendancesController.js";
import getAttendanceController from "../controllers/getAttendanceController.js";
import updateAttendanceController from "../controllers/updateAttendanceController.js";
import updateAttendanceStatusController from "../controllers/updateAttendanceStatusController.js";
import deleteAttendanceController from "../controllers/deleteAttendanceController.js";
import getMyAttendanceController from "../controllers/getMyAttendanceController.js";
import checkInController from "../controllers/checkInController.js";
import checkOutController from "../controllers/checkOutController.js";
import getAttendanceReportController from "../../reports/controllers/getAttendanceReportController.js";

import createAttendanceValidator from "../validators/createAttendanceValidator.js";
import updateAttendanceValidator from "../validators/updateAttendanceValidator.js";
import updateAttendanceStatusValidator from "../validators/updateAttendanceStatusValidator.js";

const router = express.Router();

router.post("/check-in", authMiddleware, tenantContextMiddleware, checkInController);
router.put("/check-out", authMiddleware, tenantContextMiddleware, checkOutController);
router.get("/my", authMiddleware, tenantContextMiddleware, getMyAttendanceController);
router.get("/records", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), getAttendancesController);
router.get("/report", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), getAttendanceReportController);

router.post("/", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(createAttendanceValidator), createAttendanceController);
router.get("/", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), getAttendancesController);
router.get("/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), getAttendanceController);
router.patch("/:id/status", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateAttendanceStatusValidator), updateAttendanceStatusController);
router.patch("/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateAttendanceValidator), updateAttendanceController);
router.put("/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateAttendanceValidator), updateAttendanceController);
router.delete("/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), deleteAttendanceController);

export default router;