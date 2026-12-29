import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { projectSchema } from "../models/projectModel.js";

const deleteProjectService = async ({
    tenantId, tenantConnection, projectId
}) => {
    if (!mongoose.Types.ObjectId.isValid(projectId)) {
        throw new AppError(
            "Invalid project ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Project = getTenantModel(tenantConnection, "Project", projectSchema);

    const project = await Project.findOneAndDelete({ _id: projectId, tenantId });

    if (!project) {
        throw new AppError(
            "Project not found",
            404,
            "NOT_FOUND"
        );
    }

    return project;
};

export default deleteProjectService;