import express from "express";

import authMiddleware from "../../../core/middleware/authMiddleware.js";
import tenantContextMiddleware from "../../../core/middleware/tenantContextMiddleware.js";
import roleMiddleware from "../../../core/middleware/roleMiddleware.js";
import validateMiddleware from "../../../core/middleware/validateMiddleware.js";

import createDesignationController from "../controllers/createDesignationController.js";
import getDesignationsController from "../controllers/getDesignationsController.js";
import getDesignationController from "../controllers/getDesignationController.js";
import updateDesignationController from "../controllers/updateDesignationController.js";
import updateDesignationStatusController from "../controllers/updateDesignationStatusController.js";
import deleteDesignationController from "../controllers/deleteDesignationController.js";

import createDesignationValidator from "../validators/createDesignationValidator.js";
import updateDesignationValidator from "../validators/updateDesignationValidator.js";
import updateDesignationStatusValidator from "../validators/updateDesignationStatusValidator.js";

const router = express.Router();

router.post("/", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(createDesignationValidator), createDesignationController);
router.get("/", authMiddleware, tenantContextMiddleware, getDesignationsController);
router.get("/:id", authMiddleware, tenantContextMiddleware, getDesignationController);
router.patch("/:id/status", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateDesignationStatusValidator), updateDesignationStatusController);
router.patch("/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateDesignationValidator), updateDesignationController);
router.delete("/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager" ), deleteDesignationController);

export default router;