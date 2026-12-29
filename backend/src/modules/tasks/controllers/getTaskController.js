import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getTaskService from "../services/getTaskService.js";

const getTaskController = asyncHandler(async (req, res) => {
    const task = await getTaskService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        taskId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Task retrieved successfully",
        data: task,
    });
});

export default getTaskController;