import getTenantModel from "../../../core/utils/getTenantModel.js";

import { projectSchema } from "../models/projectModel.js";

const getProjectsService = async ({
    tenantId, tenantConnection
}) => {
    const Project = getTenantModel(tenantConnection, "Project", projectSchema);

    const projects = await Project.find({ tenantId })
        .sort({ createdAt: -1 });

    return projects;
};

export default getProjectsService;