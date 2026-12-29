import getTenantModel from "../../../core/utils/getTenantModel.js";

import { applicationSchema } from "../models/applicationModel.js";

const getApplicationsService = async ({
    tenantId, tenantConnection
}) => {
    const Application = getTenantModel(tenantConnection, "Application", applicationSchema);

    const applications = await Application.find({ tenantId })
        .sort({ appliedAt: -1 });

    return applications;
};

export default getApplicationsService;