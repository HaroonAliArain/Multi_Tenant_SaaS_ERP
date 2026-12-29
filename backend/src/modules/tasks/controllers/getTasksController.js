import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getTasksService from "../services/getTasksService.js";

const getTasksController = asyncHandler(async (req, res) => {
    const tasks = await getTasksService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        projectId: req.query.projectId,
        assigneeId: req.query.assigneeId,
        status: req.query.status,
        priority: req.query.priority,
        userId: req.user.userId,
        userRole: req.user.role,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Tasks retrieved successfully",
        data: tasks,
    });
});

export default getTasksController;