import express from "express";

import authMiddleware from "../../../core/middleware/authMiddleware.js";
import tenantContextMiddleware from "../../../core/middleware/tenantContextMiddleware.js";
import roleMiddleware from "../../../core/middleware/roleMiddleware.js";

import getAttendanceReportController from "../controllers/getAttendanceReportController.js";
import getLeaveReportController from "../controllers/getLeaveReportController.js";
import getPayrollReportController from "../controllers/getPayrollReportController.js";
import getEmployeeReportController from "../controllers/getEmployeeReportController.js";
import getProjectReportController from "../controllers/getProjectReportController.js";
import getFinanceReportController from "../controllers/getFinanceReportController.js";
import getInventoryReportController from "../controllers/getInventoryReportController.js";
import getRecruitmentReportController from "../controllers/getRecruitmentReportController.js";

const router = express.Router();

router.get("/attendance", authMiddleware, tenantContextMiddleware, roleMiddleware("super_admin", "company_owner", "hr_manager"), getAttendanceReportController);
router.get("/leave", authMiddleware, tenantContextMiddleware, roleMiddleware("super_admin", "company_owner", "hr_manager"), getLeaveReportController);
router.get("/payroll", authMiddleware, tenantContextMiddleware, roleMiddleware("super_admin", "company_owner", "hr_manager"), getPayrollReportController);
router.get("/employees", authMiddleware, tenantContextMiddleware, roleMiddleware("super_admin", "company_owner", "hr_manager"), getEmployeeReportController);
router.get("/projects", authMiddleware, tenantContextMiddleware, roleMiddleware("super_admin", "company_owner", "hr_manager"), getProjectReportController);
router.get("/finance", authMiddleware, tenantContextMiddleware, roleMiddleware("super_admin", "company_owner", "hr_manager"), getFinanceReportController);
router.get("/inventory", authMiddleware, tenantContextMiddleware, roleMiddleware("super_admin", "company_owner", "hr_manager"), getInventoryReportController);
router.get("/recruitment", authMiddleware, tenantContextMiddleware, roleMiddleware("super_admin", "company_owner", "hr_manager"), getRecruitmentReportController);

export default router;