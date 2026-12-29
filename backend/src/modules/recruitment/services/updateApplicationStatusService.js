import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { applicationSchema } from "../models/applicationModel.js";
import { jobOpeningSchema } from "../models/jobOpeningModel.js";

import AppError from "../../../core/errors/appError.js";

import createNotificationService from "../../notifications/services/createNotificationService.js";

const updateApplicationStatusService = async ({
    tenantId, tenantConnection, applicationId, status, rejectionReason 
}) => {
    if (!mongoose.Types.ObjectId.isValid(applicationId)) {
        throw new AppError(
            "Invalid application ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Application = getTenantModel(tenantConnection, "Application", applicationSchema);
    const JobOpening = getTenantModel(tenantConnection, "JobOpening", jobOpeningSchema);

    const application = await Application.findOne({ _id: applicationId, tenantId });

    if (!application) {
        throw new AppError(
            "Application not found",
            404,
            "NOT_FOUND"
        );
    }

    const oldStatus = application.status;

    application.status = status;

    if (rejectionReason !== undefined) {
        application.rejectionReason = rejectionReason;
    }

    await application.save();

    if (oldStatus !== status) {
        const jobOpening = await JobOpening.findOne({
            _id: application.jobOpeningId,
            tenantId
        });

        if (jobOpening) {
            await createNotificationService({
                tenantId,
                tenantConnection,
                userId: jobOpening.createdBy,
                title: "Application Status Updated",
                message: `Application status for "${jobOpening.title}" has been changed from ${oldStatus} to ${status}.`,
                type: "system",
                referenceId: application._id,
                referenceType: "Application"
            });
        }
    }

    return application;
};

export default updateApplicationStatusService;