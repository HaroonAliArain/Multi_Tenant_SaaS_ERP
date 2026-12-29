import express from "express";

import authMiddleware from "../../../core/middleware/authMiddleware.js";
import tenantContextMiddleware from "../../../core/middleware/tenantContextMiddleware.js";
import roleMiddleware from "../../../core/middleware/roleMiddleware.js";
import validateMiddleware from "../../../core/middleware/validateMiddleware.js";
import requirePlanMin from "../../../core/middleware/planFeatureMiddleware.js";

import createPayrollController from "../controllers/createPayrollController.js";
import runPayrollController from "../controllers/runPayrollController.js";
import getPayrollsController from "../controllers/getPayrollsController.js";
import getPayrollController from "../controllers/getPayrollController.js";
import updatePayrollController from "../controllers/updatePayrollController.js";
import updatePayrollStatusController from "../controllers/updatePayrollStatusController.js";
import deletePayrollController from "../controllers/deletePayrollController.js";

import createPayrollValidator from "../validators/createPayrollValidator.js";
import runPayrollValidator from "../validators/runPayrollValidator.js";
import updatePayrollValidator from "../validators/updatePayrollValidator.js";
import updatePayrollStatusValidator from "../validators/updatePayrollStatusValidator.js";

const router = express.Router();

router.use(authMiddleware, tenantContextMiddleware, requirePlanMin("professional"));

router.post("/", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(createPayrollValidator), createPayrollController);
router.post("/run", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(runPayrollValidator), runPayrollController);
router.get("/", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager", "employee"), getPayrollsController);
router.get("/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager", "employee"), getPayrollController);
router.patch("/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updatePayrollValidator), updatePayrollController);
router.patch("/:id/status", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updatePayrollStatusValidator), updatePayrollStatusController);
router.delete("/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), deletePayrollController);

export default router;