import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import deleteTaskService from "../services/deleteTaskService.js";

const deleteTaskController = asyncHandler(async (req, res) => {
    const task = await deleteTaskService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        taskId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Task deleted successfully",
        data: task,
    });
});

export default deleteTaskController;