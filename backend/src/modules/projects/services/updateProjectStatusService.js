import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { projectSchema } from "../models/projectModel.js";

import { userSchema } from "../../users/models/userModel.js";
import { employeeSchema } from "../../employees/models/employeeModel.js";

import createNotificationService from "../../notifications/services/createNotificationService.js";

const updateProjectStatusService = async ({
    tenantId, tenantConnection, projectId, status,
}) => {
    if (!mongoose.Types.ObjectId.isValid(projectId)) {
        throw new AppError(
            "Invalid project ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Project = getTenantModel(tenantConnection, "Project", projectSchema);
    const User = getTenantModel(tenantConnection, "User", userSchema);
    const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);

    const project = await Project.findOne({ _id: projectId, tenantId });

    if (!project) {
        throw new AppError(
            "Project not found",
            404,
            "NOT_FOUND"
        );
    }

    const oldStatus = project.status;

    project.status = status;

    await project.save();

    if (oldStatus !== status) {
        const recipientUserIds = new Set();

        if (project.managerId) {
            recipientUserIds.add(project.managerId.toString());
        }

        if (project.teamMembers.length > 0) {
            const employees = await Employee.find({ _id: { $in: project.teamMembers }, tenantId });

            for (const employee of employees) {
                recipientUserIds.add(employee.userId.toString());
            }
        }

        for (const userId of recipientUserIds) {
            await createNotificationService({
                tenantId,
                tenantConnection,
                userId,
                title: "Project Status Updated",
                message: `The status of project "${project.name}" has been changed to ${status}.`,
                type: "project",
                referenceId: project._id,
                referenceType: "Project"
            });
        }
    }

    return project;
};

export default updateProjectStatusService;