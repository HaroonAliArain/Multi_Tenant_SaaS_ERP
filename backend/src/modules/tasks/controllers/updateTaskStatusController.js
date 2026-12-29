import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateTaskStatusService from "../services/updateTaskStatusService.js";

const updateTaskStatusController = asyncHandler(async (req, res) => {
    const task = await updateTaskStatusService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        taskId: req.params.id,
        updatedByUserId: req.user.userId,
        updatedByRole: req.user.role,
        status: req.body.status,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Task status updated successfully",
        data: task,
    });
});

export default updateTaskStatusController;