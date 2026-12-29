import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import createTaskService from "../services/createTaskService.js";

const createTaskController = asyncHandler(async (req, res) => {
    const task = await createTaskService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        createdByUserId: req.user.userId,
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
        statusCode: 201,
        message: "Task created successfully",
        data: task,
    });
}
);

export default createTaskController;