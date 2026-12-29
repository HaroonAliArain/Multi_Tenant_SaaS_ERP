import getTenantModel from "../../../core/utils/getTenantModel.js";

import { candidateSchema } from "../models/candidateModel.js";

const getCandidatesService = async ({
    tenantId, tenantConnection
}) => {
    const Candidate = getTenantModel(tenantConnection, "Candidate", candidateSchema);

    const candidates = await Candidate.find({ tenantId })
        .sort({ createdAt: -1 });

    return candidates;
};

export default getCandidatesService;