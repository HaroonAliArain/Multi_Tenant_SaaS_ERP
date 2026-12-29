import mongoose from "mongoose";

import AppError from "../../../core/errors/appError.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";

import { jobOpeningSchema } from "../models/jobOpeningModel.js";

const getJobOpeningService = async ({
    tenantId, tenantConnection, jobOpeningId
}) => {
    if (!mongoose.Types.ObjectId.isValid(jobOpeningId)) {
        throw new AppError(
            "Invalid job opening ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const JobOpening = getTenantModel(tenantConnection, "JobOpening", jobOpeningSchema);

    const jobOpening = await JobOpening.findOne({ _id: jobOpeningId, tenantId });

    if (!jobOpening) {
        throw new AppError(
            "Job opening not found",
            404,
            "NOT_FOUND"
        );
    }

    return jobOpening;
};

export default getJobOpeningService;