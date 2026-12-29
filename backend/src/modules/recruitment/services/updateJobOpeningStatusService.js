import mongoose from "mongoose";

import AppError from "../../../core/errors/appError.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";

import { jobOpeningSchema } from "../models/jobOpeningModel.js";

import createNotificationService from "../../notifications/services/createNotificationService.js";

const updateJobOpeningStatusService = async ({
    tenantId, tenantConnection, jobOpeningId, status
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

    const oldStatus = jobOpening.status;

    jobOpening.status = status;
    await jobOpening.save();

    if (oldStatus !== status) {
        await createNotificationService({
            tenantId,
            tenantConnection,
            userId: jobOpening.createdBy,
            title: "Job Opening Status Updated",
            message: `Job opening "${jobOpening.title}" status has been changed from ${oldStatus} to ${status}.`,
            type: "system",
            referenceId: jobOpening._id,
            referenceType: "JobOpening"
        });
    }

    return jobOpening;
};

export default updateJobOpeningStatusService;