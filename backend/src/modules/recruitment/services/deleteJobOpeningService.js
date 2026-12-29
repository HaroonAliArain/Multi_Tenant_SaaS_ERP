import mongoose from "mongoose";

import AppError from "../../../core/errors/appError.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";

import { jobOpeningSchema } from "../models/jobOpeningModel.js";

const deleteJobOpeningService = async ({
    tenantId, tenantConnection, jobOpeningId
}) => {
    if (!mongoose.Types.ObjectId.isValid(jobOpeningId)) {
        throw new AppError(
            "Invalid job opening ID",
            400,
            "INVALID_JOB_OPENING_ID"
        );
    }

    const JobOpening = getTenantModel(tenantConnection, "JobOpening", jobOpeningSchema);

    const jobOpening = await JobOpening.findOne({ _id: jobOpeningId, tenantId });

    if (!jobOpening) {
        throw new AppError(
            "Job opening not found",
            404,
            "JOB_OPENING_NOT_FOUND"
        );
    }

    await JobOpening.deleteOne({ _id: jobOpeningId, tenantId });

    return jobOpening;
};

export default deleteJobOpeningService;