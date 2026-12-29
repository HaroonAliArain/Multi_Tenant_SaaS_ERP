import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { taskSchema } from "../models/taskModel.js";
import { projectSchema } from "../../projects/models/projectModel.js";
import { employeeSchema } from "../../employees/models/employeeModel.js";
import { userSchema } from "../../users/models/userModel.js";
import { milestoneSchema } from "../../projects/models/milestoneModel.js";

import notifyTaskParticipants from "./notifyTaskParticipants.js";

const createTaskService = async ({
    tenantId, tenantConnection, createdByUserId, projectId, title, description, assigneeId, reporterId, sprintId, milestoneId, status, priority, dueDate, estimatedHours, loggedHours, tags, attachments, comments
}) => {
    const Task = getTenantModel(tenantConnection, "Task", taskSchema);
    const Project = getTenantModel(tenantConnection, "Project", projectSchema);
    const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);
    const User = getTenantModel(tenantConnection, "User", userSchema);
    const Milestone = getTenantModel(tenantConnection, "Milestone", milestoneSchema);

    if (!mongoose.Types.ObjectId.isValid(projectId)) {
        throw new AppError(
            "Invalid project ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    if (!mongoose.Types.ObjectId.isValid(assigneeId)) {
        throw new AppError(
            "Invalid assignee ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    if (!mongoose.Types.ObjectId.isValid(reporterId)) {
        throw new AppError(
            "Invalid reporter ID",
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

    const assignee = await Employee.findOne({ _id: assigneeId, tenantId });

    if (!assignee) {
        throw new AppError(
            "Assignee employee not found",
            404,
            "NOT_FOUND"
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

    if (comments && comments.length > 0) {
        const userIds = [...new Set(comments.map((comment) => comment.userId.toString()))];

        for (const userId of userIds) {
            if (!mongoose.Types.ObjectId.isValid(userId)) {
                throw new AppError(
                    "Invalid comment user ID",
                    400,
                    "VALIDATION_ERROR"
                );
            }
        }

        const users = await User.find({ _id: { $in: userIds }, tenantId });

        if (users.length !== userIds.length) {
            throw new AppError(
                "One or more comment users were not found",
                404,
                "NOT_FOUND"
            );
        }
    }

    if (sprintId) {
        if (!mongoose.Types.ObjectId.isValid(sprintId)) {
            throw new AppError(
                "Invalid sprint ID",
                400,
                "VALIDATION_ERROR"
            );
        }
    }

    if (milestoneId) {
        if (!mongoose.Types.ObjectId.isValid(milestoneId)) {
            throw new AppError(
                "Invalid milestone ID",
                400,
                "VALIDATION_ERROR"
            );
        }

        const milestone = await Milestone.findOne({
            _id: milestoneId,
            projectId,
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

    const task = await Task.create({
        tenantId,
        projectId,
        title,
        description,
        assigneeId,
        reporterId,
        sprintId,
        milestoneId,
        status,
        priority,
        dueDate,
        estimatedHours,
        loggedHours,
        tags,
        attachments,
        comments,
    });

    await notifyTaskParticipants({
        tenantId,
        tenantConnection,
        task,
        actorUserId: createdByUserId,
        title: "Task Assigned",
        message: `You have been assigned a new task: "${task.title}".`,
    });

    return task;
};

export default createTaskService;
