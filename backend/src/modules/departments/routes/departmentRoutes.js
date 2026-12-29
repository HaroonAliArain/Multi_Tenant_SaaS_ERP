import express from "express";

import authMiddleware from "../../../core/middleware/authMiddleware.js";
import tenantContextMiddleware from "../../../core/middleware/tenantContextMiddleware.js";
import roleMiddleware from "../../../core/middleware/roleMiddleware.js";
import validateMiddleware from "../../../core/middleware/validateMiddleware.js";

import createDepartmentController from "../controllers/createDepartmentController.js";
import getDepartmentsController from "../controllers/getDepartmentsController.js";
import getDepartmentController from "../controllers/getDepartmentController.js";
import updateDepartmentController from "../controllers/updateDepartmentController.js";
import updateDepartmentStatusController from "../controllers/updateDepartmentStatusController.js";
import deleteDepartmentController from "../controllers/deleteDepartmentController.js";

import createDepartmentValidator from "../validators/createDepartmentValidator.js";
import updateDepartmentValidator from "../validators/updateDepartmentValidator.js";
import updateDepartmentStatusValidator from "../validators/updateDepartmentStatusValidator.js";

const router = express.Router();

router.post("/", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(createDepartmentValidator), createDepartmentController);
router.get("/", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), getDepartmentsController);
router.get("/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), getDepartmentController);
router.patch("/:id/status", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateDepartmentStatusValidator), updateDepartmentStatusController);
router.patch("/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateDepartmentValidator), updateDepartmentController);
router.delete("/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), deleteDepartmentController);

export default router;