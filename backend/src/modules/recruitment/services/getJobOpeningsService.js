import getTenantModel from "../../../core/utils/getTenantModel.js";

import { jobOpeningSchema } from "../models/jobOpeningModel.js";

const getJobOpeningsService = async ({
    tenantId, tenantConnection
}) => {
    const JobOpening = getTenantModel(tenantConnection, "JobOpening", jobOpeningSchema);

    const jobOpenings = await JobOpening
        .find({ tenantId })
        .sort({ createdAt: -1 });

    return jobOpenings;
};

export default getJobOpeningsService;