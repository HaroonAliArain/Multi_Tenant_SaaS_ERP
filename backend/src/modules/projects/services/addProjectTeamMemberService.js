import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";
import { projectSchema } from "../models/projectModel.js";
import { employeeSchema } from "../../employees/models/employeeModel.js";

const addProjectTeamMemberService = async ({
    tenantId, tenantConnection, projectId, employeeId,
}) => {
    if (!mongoose.Types.ObjectId.isValid(projectId)) {
        throw new AppError("Invalid project ID", 400, "VALIDATION_ERROR");
    }

    if (!mongoose.Types.ObjectId.isValid(employeeId)) {
        throw new AppError("Invalid team member ID", 400, "VALIDATION_ERROR");
    }

    const Project = getTenantModel(tenantConnection, "Project", projectSchema);
    const project = await Project.findOne({ _id: projectId, tenantId });

    if (!project) {
        throw new AppError("Project not found", 404, "NOT_FOUND");
    }

    const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);
    const employee = await Employee.findOne({ _id: employeeId, tenantId });

    if (!employee) {
        throw new AppError("Team member employee not found", 404, "NOT_FOUND");
    }

    return Project.findOneAndUpdate(
        { _id: projectId, tenantId },
        { $addToSet: { teamMembers: employeeId } },
        { new: true, runValidators: true }
    );
};

export default addProjectTeamMemberService;
