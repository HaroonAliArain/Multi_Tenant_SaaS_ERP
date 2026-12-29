import express from "express";

import authMiddleware from "../../../core/middleware/authMiddleware.js";
import tenantContextMiddleware from "../../../core/middleware/tenantContextMiddleware.js";
import roleMiddleware from "../../../core/middleware/roleMiddleware.js";
import validateMiddleware from "../../../core/middleware/validateMiddleware.js";
import createPlanLimitMiddleware from "../../../core/middleware/planLimitMiddleware.js";
import storageLimitMiddleware from "../../../core/middleware/storageLimitMiddleware.js";

import createEmployeeController from "../controllers/createEmployeeController.js";
import getEmployeesController from "../controllers/getEmployeesController.js";
import getEmployeeController from "../controllers/getEmployeeController.js";
import updateEmployeeController from "../controllers/updateEmployeeController.js";
import updateEmployeeStatusController from "../controllers/updateEmployeeStatusController.js";
import deleteEmployeeController from "../controllers/deleteEmployeeController.js";
import getMyEmployeeController from "../controllers/getMyEmployeeController.js";
import updateMyEmployeeController from "../controllers/updateMyEmployeeController.js";
import {
    getEmployeeDocumentsController,
    uploadEmployeeDocumentController,
} from "../controllers/employeeDocumentControllers.js";
import uploadEmployeeDocument from "../middleware/employeeDocumentUpload.js";

import createEmployeeValidator from "../validators/createEmployeeValidator.js";
import updateEmployeeValidator from "../validators/updateEmployeeValidator.js";
import updateEmployeeStatusValidator from "../validators/updateEmployeeStatusValidator.js";
import updateMyEmployeeValidator from "../validators/updateMyEmployeeValidator.js";
import { employeeSchema } from "../models/employeeModel.js";

const router = express.Router();

router.get("/me", authMiddleware, tenantContextMiddleware, getMyEmployeeController);
router.put("/me", authMiddleware, tenantContextMiddleware, validateMiddleware(updateMyEmployeeValidator), updateMyEmployeeController);
router.get("/:id/documents", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), getEmployeeDocumentsController);
router.post(
    "/:id/documents",
    authMiddleware,
    tenantContextMiddleware,
    roleMiddleware("company_owner", "hr_manager"),
    uploadEmployeeDocument,
    storageLimitMiddleware,
    uploadEmployeeDocumentController
);

router.post(
    "/",
    authMiddleware,
    tenantContextMiddleware,
    roleMiddleware("company_owner", "hr_manager"),
    validateMiddleware(createEmployeeValidator),
    createPlanLimitMiddleware({
        resourceName: "employees",
        limitField: "maxEmployees",
        modelName: "Employee",
        schema: employeeSchema,
    }),
    createEmployeeController
);
router.get("/", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), getEmployeesController);
router.get("/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), getEmployeeController);
router.put("/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateEmployeeValidator), updateEmployeeController);
router.patch("/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateEmployeeValidator), updateEmployeeController);
router.patch("/:id/status", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateEmployeeStatusValidator), updateEmployeeStatusController);
router.delete("/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), deleteEmployeeController);

export default router;