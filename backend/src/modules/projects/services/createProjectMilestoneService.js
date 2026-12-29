import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";
import { projectSchema } from "../models/projectModel.js";
import { milestoneSchema } from "../models/milestoneModel.js";

const createProjectMilestoneService = async ({
    tenantId, tenantConnection, projectId, title, description, dueDate,
}) => {
    if (!mongoose.Types.ObjectId.isValid(projectId)) {
        throw new AppError("Invalid project ID", 400, "VALIDATION_ERROR");
    }

    const Project = getTenantModel(tenantConnection, "Project", projectSchema);
    const project = await Project.findOne({ _id: projectId, tenantId });

    if (!project) {
        throw new AppError("Project not found", 404, "NOT_FOUND");
    }

    const Milestone = getTenantModel(tenantConnection, "Milestone", milestoneSchema);
    return Milestone.create({
        tenantId,
        projectId,
        title,
        description,
        dueDate,
    });
};

export default createProjectMilestoneService;
