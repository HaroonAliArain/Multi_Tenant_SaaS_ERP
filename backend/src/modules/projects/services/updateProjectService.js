import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { projectSchema } from "../models/projectModel.js";

import { userSchema } from "../../users/models/userModel.js";
import { employeeSchema } from "../../employees/models/employeeModel.js";

import createNotificationService from "../../notifications/services/createNotificationService.js";

const updateProjectService = async ({
    tenantId, tenantConnection, projectId, updates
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

    if (updates.managerId) {
        const manager = await User.findOne({ _id: updates.managerId, tenantId });

        if (!manager) {
            throw new AppError(
                "Project manager not found",
                404,
                "NOT_FOUND"
            );
        }
    }

    if (updates.teamMembers) {
        const employeeIds = [...new Set(updates.teamMembers.map((id) => id.toString()))];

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

        updates.teamMembers = employeeIds;
    }

    const finalStartDate = updates.startDate ?? project.startDate;
    const finalEndDate = updates.endDate ?? project.endDate;
    const finalDeadline = updates.deadline ?? project.deadline;

    if (finalStartDate > finalEndDate) {
        throw new AppError(
            "Start date cannot be after end date",
            400,
            "VALIDATION_ERROR"
        );
    }

    if (finalDeadline < finalStartDate) {
        throw new AppError(
            "Deadline cannot be before end date",
            400,
            "VALIDATION_ERROR"
        );
    }

    if (updates.name) {
        const existingProject =
            await Project.findOne({
                tenantId,
                name: updates.name,
                _id: { $ne: projectId },
            });

        if (existingProject) {
            throw new AppError(
                "Project with this name already exists",
                409,
                "CONFLICT"
            );
        }
    }

    const oldTeamMemberIds = project.teamMembers.map((id) => id.toString());
    const oldManagerId = project.managerId.toString();

    Object.assign(project, updates);

    await project.save();

    if (updates.teamMembers) {
        const newTeamMemberIds = updates.teamMembers.filter((id) => !oldTeamMemberIds.includes(id.toString()));

        for (const employeeId of newTeamMemberIds) {
            const employee = await Employee.findOne({ _id: employeeId, tenantId });

            if (employee) {
                await createNotificationService({
                    tenantId,
                    tenantConnection,
                    userId: employee.userId,
                    title: "Added to Project",
                    message: "You have been added to a project.",
                    type: "project",
                    referenceId: project._id,
                    referenceType: "Project"
                });
            }
        }
    }

    if (updates.teamMembers) {
        const removedTeamMemberIds = oldTeamMemberIds.filter(
            (id) => !updates.teamMembers.includes(id)
        );

        for (const employeeId of removedTeamMemberIds) {
            const employee = await Employee.findOne({ _id: employeeId, tenantId });

            if (employee) {
                await createNotificationService({
                    tenantId,
                    tenantConnection,
                    userId: employee.userId,
                    title: "Removed from Project",
                    message: "You have been removed from a project.",
                    type: "project",
                    referenceId: project._id,
                    referenceType: "Project"
                });
            }
        }
    }

    if (updates.managerId && oldManagerId !== updates.managerId.toString()) {
        await createNotificationService({
            tenantId,
            tenantConnection,
            userId: updates.managerId,
            title: "Project Manager Assigned",
            message: "You have been assigned as the manager of a project.",
            type: "project",
            referenceId: project._id,
            referenceType: "Project"
        });
    }


    return project;
};

export default updateProjectService;