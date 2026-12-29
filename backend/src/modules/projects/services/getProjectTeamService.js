import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";
import { projectSchema } from "../models/projectModel.js";
import { employeeSchema } from "../../employees/models/employeeModel.js";

const getProjectTeamService = async ({ tenantId, tenantConnection, projectId }) => {
    if (!mongoose.Types.ObjectId.isValid(projectId)) {
        throw new AppError("Invalid project ID", 400, "VALIDATION_ERROR");
    }

    const Project = getTenantModel(tenantConnection, "Project", projectSchema);
    const project = await Project.findOne({ _id: projectId, tenantId });

    if (!project) {
        throw new AppError("Project not found", 404, "NOT_FOUND");
    }

    const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);
    return Employee.find({
        _id: { $in: project.teamMembers },
        tenantId,
    }).select("_id userId phone profilePhoto departmentId designationId employeeCode status");
};

export default getProjectTeamService;
