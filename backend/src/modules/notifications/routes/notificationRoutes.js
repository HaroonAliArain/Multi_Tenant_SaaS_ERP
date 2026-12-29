import express from "express";

import authMiddleware from "../../../core/middleware/authMiddleware.js";
import tenantContextMiddleware from "../../../core/middleware/tenantContextMiddleware.js";
import roleMiddleware from "../../../core/middleware/roleMiddleware.js";
import validateMiddleware from "../../../core/middleware/validateMiddleware.js";

import createNotificationController from "../controllers/createNotificationController.js";
import getNotificationsController from "../controllers/getNotificationsController.js";
import getNotificationController from "../controllers/getNotificationController.js";
import updateNotificationController from "../controllers/updateNotificationController.js";
import markNotificationReadController from "../controllers/markNotificationReadController.js";
import deleteNotificationController from "../controllers/deleteNotificationController.js";

import createNotificationValidator from "../validators/createNotificationValidator.js";
import updateNotificationValidator from "../validators/updateNotificationValidator.js";


const router = express.Router();

router.post("/", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(createNotificationValidator), createNotificationController);
router.get("/", authMiddleware, tenantContextMiddleware, getNotificationsController);
router.get("/:id", authMiddleware, tenantContextMiddleware, getNotificationController);
router.patch("/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateNotificationValidator), updateNotificationController);
router.patch("/:id/read", authMiddleware, tenantContextMiddleware, markNotificationReadController);
router.delete("/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), deleteNotificationController);

export default router;