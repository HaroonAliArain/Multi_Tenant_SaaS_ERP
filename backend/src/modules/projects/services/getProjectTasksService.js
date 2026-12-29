import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";
import { projectSchema } from "../models/projectModel.js";
import { taskSchema } from "../../tasks/models/taskModel.js";

const getProjectTasksService = async ({ tenantId, tenantConnection, projectId }) => {
    if (!mongoose.Types.ObjectId.isValid(projectId)) {
        throw new AppError("Invalid project ID", 400, "VALIDATION_ERROR");
    }

    const Project = getTenantModel(tenantConnection, "Project", projectSchema);
    const project = await Project.findOne({ _id: projectId, tenantId });

    if (!project) {
        throw new AppError("Project not found", 404, "NOT_FOUND");
    }

    const Task = getTenantModel(tenantConnection, "Task", taskSchema);
    return Task.find({ projectId, tenantId }).sort({ createdAt: -1 });
};

export default getProjectTasksService;
