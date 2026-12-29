import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { applicationSchema } from "../models/applicationModel.js";
import { candidateSchema } from "../models/candidateModel.js";
import { jobOpeningSchema } from "../models/jobOpeningModel.js";

import AppError from "../../../core/errors/appError.js";

import createNotificationService from "../../notifications/services/createNotificationService.js";

const createApplicationService = async ({
    tenantId, tenantConnection, candidateId, jobOpeningId, coverLetter, appliedAt, status, rejectionReason, notes
}) => {
    if (!mongoose.Types.ObjectId.isValid(candidateId)) {
        throw new AppError(
            "Invalid candidate ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    if (!mongoose.Types.ObjectId.isValid(jobOpeningId)) {
        throw new AppError(
            "Invalid job opening ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Application = getTenantModel(tenantConnection, "Application", applicationSchema);
    const Candidate = getTenantModel(tenantConnection, "Candidate", candidateSchema);
    const JobOpening = getTenantModel(tenantConnection, "JobOpening", jobOpeningSchema);

    const candidate = await Candidate.findOne({ _id: candidateId, tenantId });

    if (!candidate) {
        throw new AppError(
            "Candidate not found",
            404,
            "NOT_FOUND"
        );
    }

    const jobOpening = await JobOpening.findOne({ _id: jobOpeningId, tenantId });

    if (!jobOpening) {
        throw new AppError(
            "Job opening not found",
            404,
            "NOT_FOUND"
        );
    }

    const existingApplication = await Application.findOne({ tenantId, candidateId, jobOpeningId });

    if (existingApplication) {
        throw new AppError(
            "Candidate has already applied for this job opening",
            409,
            "CONFLICT"
        );
    }

    const application = await Application.create({
        tenantId,
        candidateId,
        jobOpeningId,
        coverLetter,
        appliedAt: appliedAt ? new Date(appliedAt) : undefined,
        status,
        rejectionReason,
        notes,
    });

    await createNotificationService({
        tenantId,
        tenantConnection,
        userId: jobOpening.createdBy,
        title: "New Job Application",
        message: `A new application has been received for job opening "${jobOpening.title}".`,
        type: "system",
        referenceId: application._id,
        referenceType: "Application"
    });

    return application;
};

export default createApplicationService;