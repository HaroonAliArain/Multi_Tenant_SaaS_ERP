import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateTaskService from "../services/updateTaskService.js";

const updateTaskController = asyncHandler(async (req, res) => {
    const task = await updateTaskService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        taskId: req.params.id,
        updatedByUserId: req.user.userId,
        updatedByRole: req.user.role,

        projectId: req.body.projectId,
        title: req.body.title,
        description: req.body.description,
        assigneeId: req.body.assigneeId,
        reporterId: req.body.reporterId,
        sprintId: req.body.sprintId,
        milestoneId: req.body.milestoneId,
        status: req.body.status,
        priority: req.body.priority,
        dueDate: req.body.dueDate,
        estimatedHours: req.body.estimatedHours,
        loggedHours: req.body.loggedHours,
        tags: req.body.tags,
        attachments: req.body.attachments,
        comments: req.body.comments,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Task updated successfully",
        data: task,
    });
});

export default updateTaskController;