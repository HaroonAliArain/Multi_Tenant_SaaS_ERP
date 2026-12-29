import express from "express";

import authMiddleware from "../../../core/middleware/authMiddleware.js";
import tenantContextMiddleware from "../../../core/middleware/tenantContextMiddleware.js";
import roleMiddleware from "../../../core/middleware/roleMiddleware.js";
import validateMiddleware from "../../../core/middleware/validateMiddleware.js";

import createUserController from "../controllers/createUserController.js";
import getUsersController from "../controllers/getUsersController.js";
import updateUserController from "../controllers/updateUserController.js";
import deleteUserController from "../controllers/deleteUserController.js";
import getUserController from "../controllers/getUserController.js";
import updateUserStatusController from "../controllers/updateUserStatusController.js";

import createUserValidator from "../validators/createUserValidator.js";
import updateUserValidator from "../validators/updateUserValidator.js";
import updateUserStatusValidator from "../validators/updateUserStatusValidator.js";


const router = express.Router();

router.post("/", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner"), validateMiddleware(createUserValidator), createUserController);
router.get("/", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), getUsersController);
router.get("/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), getUserController);
router.patch("/:id/status", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner"), validateMiddleware(updateUserStatusValidator), updateUserStatusController);
router.patch("/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateUserValidator), updateUserController);
router.delete("/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner"), deleteUserController);

export default router;