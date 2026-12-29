import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";
import addTaskCommentService from "../services/addTaskCommentService.js";

const addTaskCommentController = asyncHandler(async (req, res) => {
    const task = await addTaskCommentService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        taskId: req.params.id,
        userId: req.user.userId,
        message: req.body.message,
    });

    return sendSuccess(res, {
        statusCode: 201,
        message: "Task comment added successfully",
        data: task,
    });
});

export default addTaskCommentController;
