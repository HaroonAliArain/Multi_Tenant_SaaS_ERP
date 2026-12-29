import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";
import { logTaskTimeService, getTaskTimeLogsService } from "../services/logTaskTimeService.js";

const logTaskTimeController = asyncHandler(async (req, res) => {
    const task = await logTaskTimeService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        taskId: req.params.id,
        userId: req.user.userId,
        role: req.user.role,
        hours: req.body.hours,
        date: req.body.date,
        description: req.body.description,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Task time logged successfully",
        data: task,
    });
});

const getTaskTimeLogsController = asyncHandler(async (req, res) => {
    const result = await getTaskTimeLogsService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        taskId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Task time logs retrieved successfully",
        data: result,
    });
});

export {
    logTaskTimeController,
    getTaskTimeLogsController,
};
export default logTaskTimeController;
