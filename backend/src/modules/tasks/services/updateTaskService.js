import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { taskSchema } from "../models/taskModel.js";
import { projectSchema } from "../../projects/models/projectModel.js";
import { employeeSchema } from "../../employees/models/employeeModel.js";
import { userSchema } from "../../users/models/userModel.js";
import { milestoneSchema } from "../../projects/models/milestoneModel.js";

import notifyTaskParticipants from "./notifyTaskParticipants.js";

const updateTaskService = async ({
    tenantId, tenantConnection, taskId, updatedByUserId, updatedByRole, projectId, title, description, assigneeId, reporterId, sprintId, milestoneId, status, priority, dueDate, estimatedHours, loggedHours, tags, attachments, comments
}) => {
    const Task = getTenantModel(tenantConnection, "Task", taskSchema);
    const Project = getTenantModel(tenantConnection, "Project", projectSchema);
    const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);
    const User = getTenantModel(tenantConnection, "User", userSchema);
    const Milestone = getTenantModel(tenantConnection, "Milestone", milestoneSchema);

    const task = await Task.findOne({ _id: taskId, tenantId });

    if (!task) {
        throw new AppError(
            "Task not found",
            404,
            "NOT_FOUND"
        );
    }

    if (updatedByRole === "employee") {
        const employee = await Employee.findOne({
            _id: task.assigneeId,
            userId: updatedByUserId,
            tenantId,
        }).select("_id").lean();
        if (!employee) {
            throw new AppError(
                "Only the assigned employee can update this task",
                403,
                "FORBIDDEN"
            );
        }

        const disallowedFields = [
            ["projectId", projectId],
            ["title", title],
            ["assigneeId", assigneeId],
            ["reporterId", reporterId],
            ["sprintId", sprintId],
            ["milestoneId", milestoneId],
            ["status", status],
            ["priority", priority],
            ["estimatedHours", estimatedHours],
            ["loggedHours", loggedHours],
            ["comments", comments],
        ].filter(([, value]) => value !== undefined);
        if (disallowedFields.length > 0) {
            throw new AppError(
                "Assignees may only update the task description, due date, tags, and attachments",
                403,
                "FORBIDDEN",
                { fields: disallowedFields.map(([field]) => field) }
            );
        }
    }

    // Validate project
    if (projectId) {
        if (!mongoose.Types.ObjectId.isValid(projectId)) {
            throw new AppError(
                "Invalid project ID",
                400,
                "VALIDATION_ERROR"
            );
        }

        const project = await Project.findOne({ _id: projectId, tenantId });

        if (!project) {
            throw new AppError(
                "Project not found",
                404,
                "NOT_FOUND"
            );
        }
    }

    // Validate assignee
    if (assigneeId !== undefined) {
        if (!mongoose.Types.ObjectId.isValid(assigneeId)) {
            throw new AppError(
                "Invalid assignee ID",
                400,
                "VALIDATION_ERROR"
            );
        }

        const assignee = await Employee.findOne({ _id: assigneeId, tenantId });

        if (!assignee) {
            throw new AppError(
                "Assignee employee not found",
                404,
                "NOT_FOUND"
            );
        }
    }

    // Validate reporter
    if (reporterId) {
        if (!mongoose.Types.ObjectId.isValid(reporterId)) {
            throw new AppError(
                "Invalid reporter ID",
                400,
                "VALIDATION_ERROR"
            );
        }

        const reporter = await Employee.findOne({ _id: reporterId, tenantId });

        if (!reporter) {
            throw new AppError(
                "Reporter employee not found",
                404,
                "NOT_FOUND"
            );
        }
    }

    // Validate sprint
    if (sprintId && !mongoose.Types.ObjectId.isValid(sprintId)) {
        throw new AppError(
            "Invalid sprint ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    // Validate milestone
    const targetMilestoneId = milestoneId !== undefined
        ? milestoneId
        : projectId !== undefined ? task.milestoneId : undefined;

    if (targetMilestoneId) {
        if (!mongoose.Types.ObjectId.isValid(targetMilestoneId)) {
            throw new AppError(
                "Invalid milestone ID",
                400,
                "VALIDATION_ERROR"
            );
        }

        const milestone = await Milestone.findOne({
            _id: targetMilestoneId,
            projectId: projectId || task.projectId,
            tenantId,
        });

        if (!milestone) {
            throw new AppError(
                "Milestone not found for this project",
                404,
                "NOT_FOUND"
            );
        }
    }

    // Validate comment users
    if (comments && comments.length > 0) {
        const userIds = [...new Set(comments.map((comment) => comment.userId.toString()))];

        const users = await User.find({ _id: { $in: userIds }, tenantId });

        if (users.length !== userIds.length) {
            throw new AppError(
                "One or more comment users were not found",
                404,
                "NOT_FOUND"
            );
        }
    }

    const updateData = {};

    if (projectId !== undefined) {
        updateData.projectId = projectId;
    }

    if (title !== undefined) {
        updateData.title = title;
    }

    if (description !== undefined) {
        updateData.description = description;
    }

    if (assigneeId !== undefined) {
        updateData.assigneeId = assigneeId;
    }

    if (reporterId !== undefined) {
        updateData.reporterId = reporterId;
    }

    if (sprintId !== undefined) {
        updateData.sprintId = sprintId;
    }

    if (milestoneId !== undefined) {
        updateData.milestoneId = milestoneId;
    }

    if (status !== undefined) {
        updateData.status = status;
    }

    if (priority !== undefined) {
        updateData.priority = priority;
    }

    if (dueDate !== undefined) {
        updateData.dueDate = dueDate;
    }

    if (estimatedHours !== undefined) {
        updateData.estimatedHours = estimatedHours;
    }

    if (loggedHours !== undefined) {
        updateData.loggedHours = loggedHours;
    }

    if (tags !== undefined) {
        updateData.tags = tags;
    }

    if (attachments !== undefined) {
        updateData.attachments = attachments;
    }

    if (comments !== undefined) {
        updateData.comments = comments;
    }

    const updatedTask = await Task.findOneAndUpdate(
        { _id: taskId, tenantId },
        updateData,
        { new: true, runValidators: true }
    );

    if (Object.keys(updateData).length > 0) {
        const title = comments !== undefined && comments.length > task.comments.length
            ? "New Task Comment"
            : status !== undefined && status !== task.status
                ? "Task Status Updated"
                : assigneeId !== undefined && task.assigneeId?.toString() !== assigneeId.toString()
                    ? "Task Assigned"
                    : "Task Updated";

        const message = title === "New Task Comment"
            ? "A new comment was added to a task you are involved with."
            : title === "Task Status Updated"
                ? `The status of "${updatedTask.title}" has been changed to ${updatedTask.status}.`
                : title === "Task Assigned"
                    ? `"${updatedTask.title}" has been assigned to a team member.`
                    : `"${updatedTask.title}" was updated.`;

        await notifyTaskParticipants({
            tenantId,
            tenantConnection,
            task: updatedTask,
            actorUserId: updatedByUserId,
            title,
            message,
        });
    }

    return updatedTask;
};

export default updateTaskService;