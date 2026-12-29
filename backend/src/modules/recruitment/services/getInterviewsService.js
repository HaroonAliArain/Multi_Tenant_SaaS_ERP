import getTenantModel from "../../../core/utils/getTenantModel.js";

import { interviewSchema } from "../models/interviewModel.js";

const getInterviewsService = async ({
    tenantId, tenantConnection
}) => {
    const Interview = getTenantModel(tenantConnection, "Interview", interviewSchema);

    const interviews = await Interview.find({ tenantId })
        .sort({ scheduledAt: 1 });

    return interviews;
};

export default getInterviewsService;