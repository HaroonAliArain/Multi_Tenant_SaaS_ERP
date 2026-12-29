import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";
import createProjectMilestoneService from "../services/createProjectMilestoneService.js";

const createProjectMilestoneController = asyncHandler(async (req, res) => {
    const milestone = await createProjectMilestoneService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        projectId: req.params.id,
        title: req.body.title,
        description: req.body.description,
        dueDate: req.body.dueDate,
    });

    return sendSuccess(res, {
        statusCode: 201,
        message: "Project milestone created successfully",
        data: milestone,
    });
});

export default createProjectMilestoneController;
