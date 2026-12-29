import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import createProjectService from "../services/createProjectService.js";

const createProjectController = asyncHandler(async (req, res) => {
    const project = await createProjectService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,

        name: req.body.name,
        description: req.body.description,
        managerId: req.body.managerId,
        clientId: req.body.clientId,
        teamMembers: req.body.teamMembers || [],
        startDate: req.body.startDate,
        endDate: req.body.endDate,
        deadline: req.body.deadline,
        budget: req.body.budget,
        status: req.body.status,
        priority: req.body.priority,
        progress: req.body.progress,
        tags: req.body.tags || [],
    });

    return sendSuccess(res, {
        statusCode: 201,
        message: "Project created successfully",
        data: project,
    });
}
);

export default createProjectController;