import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { projectSchema } from "../models/projectModel.js";

import { userSchema } from "../../users/models/userModel.js";
import { employeeSchema } from "../../employees/models/employeeModel.js";

import createNotificationService from "../../notifications/services/createNotificationService.js";

import AppError from "../../../core/errors/appError.js";

const createProjectService = async ({
    tenantId, tenantConnection, name, description, managerId, clientId, teamMembers, startDate, endDate, deadline, budget, status, priority, progress, tags
}) => {
    const Project = getTenantModel(tenantConnection, "Project", projectSchema);
    const User = getTenantModel(tenantConnection, "User", userSchema);
    const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);

    if (!mongoose.Types.ObjectId.isValid(managerId)) {
        throw new AppError(
            "Invalid manager ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    if (!mongoose.Types.ObjectId.isValid(clientId)) {
        throw new AppError(
            "Invalid client ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const manager = await User.findOne({ _id: managerId, tenantId });

    if (!manager) {
        throw new AppError(
            "Project manager not found",
            404,
            "NOT_FOUND"
        );
    }

    const employeeIds = [...new Set(teamMembers.map((id) => id.toString()))];

    for (const employeeId of employeeIds) {
        if (!mongoose.Types.ObjectId.isValid(employeeId)) {
            throw new AppError(
                "Invalid team member ID",
                400,
                "VALIDATION_ERROR"
            );
        }
    }

    if (employeeIds.length > 0) {
        const employees = await Employee.find({ _id: { $in: employeeIds }, tenantId });

        if (employees.length !== employeeIds.length) {
            throw new AppError(
                "One or more team members were not found",
                404,
                "NOT_FOUND"
            );
        }
    }

    const existingProject = await Project.findOne({ tenantId, name });

    if (existingProject) {
        throw new AppError(
            "Project with this name already exists",
            409,
            "CONFLICT"
        );
    }

    const project = await Project.create({
        tenantId,
        name,
        description,
        managerId,
        clientId,
        teamMembers: employeeIds,
        startDate,
        endDate,
        deadline,
        budget,
        status,
        priority,
        progress,
        tags,
    });

    const employees = await Employee.find({ _id: { $in: employeeIds }, tenantId });

    for (const employee of employees) {
        await createNotificationService({
            tenantId,
            tenantConnection,
            userId: employee.userId,
            title: "New Project Assigned",
            message: "You have been added to a new project.",
            type: "project",
            referenceId: project._id,
            referenceType: "Project"
        });
    }

    return project;
};

export default createProjectService;