import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { candidateSchema } from "../models/candidateModel.js";

import AppError from "../../../core/errors/appError.js";

const deleteCandidateService = async ({
    tenantId, tenantConnection, candidateId
}) => {
    if (!mongoose.Types.ObjectId.isValid(candidateId)) {
        throw new AppError(
            "Invalid candidate ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Candidate = getTenantModel(tenantConnection, "Candidate", candidateSchema);

    const candidate = await Candidate.findOneAndDelete({ _id: candidateId, tenantId });

    if (!candidate) {
        throw new AppError(
            "Candidate not found",
            404,
            "NOT_FOUND"
        );
    }

    return candidate;
};

export default deleteCandidateService;