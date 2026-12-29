import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { applicationSchema } from "../models/applicationModel.js";
import { candidateSchema } from "../models/candidateModel.js";
import { jobOpeningSchema } from "../models/jobOpeningModel.js";

import AppError from "../../../core/errors/appError.js";

const updateApplicationService = async ({
    tenantId, tenantConnection, applicationId, candidateId, jobOpeningId, coverLetter, appliedAt, rejectionReason, notes
}) => {
    if (!mongoose.Types.ObjectId.isValid(applicationId)) {
        throw new AppError(
            "Invalid application ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Application = getTenantModel(tenantConnection, "Application", applicationSchema);
    const Candidate = getTenantModel(tenantConnection, "Candidate", candidateSchema);
    const JobOpening = getTenantModel(tenantConnection, "JobOpening", jobOpeningSchema);

    const application = await Application.findOne({ _id: applicationId, tenantId });

    if (!application) {
        throw new AppError(
            "Application not found",
            404,
            "NOT_FOUND"
        );
    }

    const newCandidateId = candidateId || application.candidateId;
    const newJobOpeningId = jobOpeningId || application.jobOpeningId;

    if (!mongoose.Types.ObjectId.isValid(newCandidateId)) {
        throw new AppError(
            "Invalid candidate ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    if (!mongoose.Types.ObjectId.isValid(newJobOpeningId)) {
        throw new AppError(
            "Invalid job opening ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const candidate = await Candidate.findOne({ _id: newCandidateId, tenantId });

    if (!candidate) {
        throw new AppError(
            "Candidate not found",
            404,
            "NOT_FOUND"
        );
    }

    const jobOpening = await JobOpening.findOne({ _id: newJobOpeningId, tenantId });

    if (!jobOpening) {
        throw new AppError(
            "Job opening not found",
            404,
            "NOT_FOUND"
        );
    }

    const duplicateApplication = await Application.findOne({
        tenantId,
        candidateId: newCandidateId,
        jobOpeningId: newJobOpeningId,
        _id: { $ne: applicationId },
    });

    if (duplicateApplication) {
        throw new AppError(
            "Candidate has already applied for this job opening",
            409,
            "CONFLICT"
        );
    }

    application.candidateId = newCandidateId;
    application.jobOpeningId = newJobOpeningId;

    if (coverLetter !== undefined) {
        application.coverLetter = coverLetter;
    }

    if (appliedAt !== undefined) {
        application.appliedAt = new Date(appliedAt);
    }

    if (rejectionReason !== undefined) {
        application.rejectionReason = rejectionReason;
    }

    if (notes !== undefined) {
        application.notes = notes;
    }

    await application.save();

    return application;
};

export default updateApplicationService;