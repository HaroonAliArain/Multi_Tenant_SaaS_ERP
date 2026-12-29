import express from "express";

import authMiddleware from "../../../core/middleware/authMiddleware.js";
import tenantContextMiddleware from "../../../core/middleware/tenantContextMiddleware.js";
import roleMiddleware from "../../../core/middleware/roleMiddleware.js";
import validateMiddleware from "../../../core/middleware/validateMiddleware.js";

import createTaskController from "../controllers/createTaskController.js";
import getTasksController from "../controllers/getTasksController.js";
import getTaskController from "../controllers/getTaskController.js";
import updateTaskController from "../controllers/updateTaskController.js";
import updateTaskStatusController from "../controllers/updateTaskStatusController.js";
import deleteTaskController from "../controllers/deleteTaskController.js";
import addTaskCommentController from "../controllers/addTaskCommentController.js";
import { logTaskTimeController, getTaskTimeLogsController } from "../controllers/logTaskTimeController.js";

import createTaskValidator from "../validators/createTaskValidator.js";
import updateTaskValidator from "../validators/updateTaskValidator.js";
import updateTaskStatusValidator from "../validators/updateTaskStatusValidator.js";
import createTaskCommentValidator from "../validators/createTaskCommentValidator.js";
import logTaskTimeValidator from "../validators/logTaskTimeValidator.js";

const router = express.Router();

router.post("/", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "project_manager"), validateMiddleware(createTaskValidator), createTaskController);
router.get("/", authMiddleware, tenantContextMiddleware, getTasksController);
router.get("/:id", authMiddleware, tenantContextMiddleware, getTaskController);
router.post("/:id/comments", authMiddleware, tenantContextMiddleware, validateMiddleware(createTaskCommentValidator), addTaskCommentController);

// Task Time Logging
router.post("/:id/time-log", authMiddleware, tenantContextMiddleware, validateMiddleware(logTaskTimeValidator), logTaskTimeController);
router.post("/:id/time-logs", authMiddleware, tenantContextMiddleware, validateMiddleware(logTaskTimeValidator), logTaskTimeController);
router.get("/:id/time-log", authMiddleware, tenantContextMiddleware, getTaskTimeLogsController);
router.get("/:id/time-logs", authMiddleware, tenantContextMiddleware, getTaskTimeLogsController);

router.patch("/:id/status", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "project_manager", "employee"), validateMiddleware(updateTaskStatusValidator), updateTaskStatusController);
router.put("/:id/status", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "project_manager", "employee"), validateMiddleware(updateTaskStatusValidator), updateTaskStatusController);
router.patch("/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "project_manager"), validateMiddleware(updateTaskValidator), updateTaskController);
router.put("/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "project_manager", "employee"), validateMiddleware(updateTaskValidator), updateTaskController);
router.delete("/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "project_manager"), deleteTaskController);

export default router;
