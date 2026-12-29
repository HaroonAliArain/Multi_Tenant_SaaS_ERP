import express from "express";

import authMiddleware from "../../../core/middleware/authMiddleware.js";
import tenantContextMiddleware from "../../../core/middleware/tenantContextMiddleware.js";
import roleMiddleware from "../../../core/middleware/roleMiddleware.js";
import validateMiddleware from "../../../core/middleware/validateMiddleware.js";
import createPlanLimitMiddleware from "../../../core/middleware/planLimitMiddleware.js";
import requirePlanMin from "../../../core/middleware/planFeatureMiddleware.js";

import createProjectController from "../controllers/createProjectController.js";
import getProjectsController from "../controllers/getProjectsController.js";
import getProjectController from "../controllers/getProjectController.js";
import updateProjectController from "../controllers/updateProjectController.js";
import updateProjectStatusController from "../controllers/updateProjectStatusController.js";
import deleteProjectController from "../controllers/deleteProjectController.js";
import getProjectTasksController from "../controllers/getProjectTasksController.js";
import getProjectTeamController from "../controllers/getProjectTeamController.js";
import addProjectTeamMemberController from "../controllers/addProjectTeamMemberController.js";
import getProjectMilestonesController from "../controllers/getProjectMilestonesController.js";
import createProjectMilestoneController from "../controllers/createProjectMilestoneController.js";

import createProjectValidator from "../validators/createProjectValidator.js";
import updateProjectValidator from "../validators/updateProjectValidator.js";
import updateProjectStatusValidator from "../validators/updateProjectStatusValidator.js";
import addProjectTeamMemberValidator from "../validators/addProjectTeamMemberValidator.js";
import createMilestoneValidator from "../validators/createMilestoneValidator.js";
import { projectSchema } from "../models/projectModel.js";

const router = express.Router();

router.use(authMiddleware, tenantContextMiddleware, requirePlanMin("starter"));

router.post(
    "/",
    authMiddleware,
    tenantContextMiddleware,
    roleMiddleware("company_owner", "project_manager"),
    validateMiddleware(createProjectValidator),
    createPlanLimitMiddleware({
        resourceName: "projects",
        limitField: "maxProjects",
        modelName: "Project",
        schema: projectSchema,
    }),
    createProjectController
);
router.get("/", authMiddleware, tenantContextMiddleware, getProjectsController);
router.get("/:id/tasks", authMiddleware, tenantContextMiddleware, getProjectTasksController);
router.get("/:id/team", authMiddleware, tenantContextMiddleware, getProjectTeamController);
router.post("/:id/team", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "project_manager"), validateMiddleware(addProjectTeamMemberValidator), addProjectTeamMemberController);
router.get("/:id/milestones", authMiddleware, tenantContextMiddleware, getProjectMilestonesController);
router.post("/:id/milestones", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "project_manager"), validateMiddleware(createMilestoneValidator), createProjectMilestoneController);
router.get("/:id", authMiddleware, tenantContextMiddleware, getProjectController);
router.patch("/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "project_manager"), validateMiddleware(updateProjectValidator), updateProjectController);
router.put("/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "project_manager"), validateMiddleware(updateProjectValidator), updateProjectController);
router.patch("/:id/status", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "project_manager"), validateMiddleware(updateProjectStatusValidator), updateProjectStatusController);
router.delete("/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner"), deleteProjectController);

export default router;