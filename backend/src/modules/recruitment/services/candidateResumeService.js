import mongoose from "mongoose";
import AppError from "../../../core/errors/appError.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";
import { candidateSchema } from "../models/candidateModel.js";
import { uploadFileToCloudinary, getSignedDownloadUrl } from "../../../core/services/cloudStorageService.js";
import { cloudinary } from "../../../config/cloudinary.js";

const uploadCandidateResume = async ({
    tenantId,
    tenantConnection,
    candidateId,
    file,
    cloudinaryClient = cloudinary,
}) => {
    if (!mongoose.Types.ObjectId.isValid(candidateId)) {
        throw new AppError("Invalid candidate ID", 400, "VALIDATION_ERROR");
    }

    if (!file) {
        throw new AppError("A resume file is required", 400, "VALIDATION_ERROR");
    }

    const Candidate = getTenantModel(tenantConnection, "Candidate", candidateSchema);
    const candidate = await Candidate.findOne({ _id: candidateId, tenantId });

    if (!candidate) {
        throw new AppError("Candidate not found", 404, "NOT_FOUND");
    }

    const uploaded = await uploadFileToCloudinary({
        file,
        folder: `tenants/${tenantId}/resumes`,
        cloudinaryClient,
    });

    candidate.resumeMetadata = {
        publicId: uploaded.publicId,
        originalName: uploaded.originalName,
        format: uploaded.format,
        size: uploaded.size || file.size || 0,
        uploadedAt: uploaded.uploadedAt,
    };

    const downloadInfo = getSignedDownloadUrl({
        publicId: uploaded.publicId,
        format: uploaded.format,
        cloudinaryClient,
    });

    candidate.resumeUrl = downloadInfo.downloadUrl;
    await candidate.save();

    return {
        candidateId: candidate._id,
        resumeUrl: downloadInfo.downloadUrl,
        expiresAt: downloadInfo.expiresAt,
        metadata: candidate.resumeMetadata,
    };
};

const getCandidateResume = async ({
    tenantId,
    tenantConnection,
    candidateId,
    cloudinaryClient = cloudinary,
}) => {
    if (!mongoose.Types.ObjectId.isValid(candidateId)) {
        throw new AppError("Invalid candidate ID", 400, "VALIDATION_ERROR");
    }

    const Candidate = getTenantModel(tenantConnection, "Candidate", candidateSchema);
    const candidate = await Candidate.findOne({ _id: candidateId, tenantId }).lean();

    if (!candidate) {
        throw new AppError("Candidate not found", 404, "NOT_FOUND");
    }

    if (candidate.resumeMetadata?.publicId) {
        const downloadInfo = getSignedDownloadUrl({
            publicId: candidate.resumeMetadata.publicId,
            format: candidate.resumeMetadata.format,
            cloudinaryClient,
        });

        return {
            candidateId: candidate._id,
            resumeUrl: downloadInfo.downloadUrl,
            expiresAt: downloadInfo.expiresAt,
            metadata: candidate.resumeMetadata,
        };
    }

    if (candidate.resumeUrl) {
        return {
            candidateId: candidate._id,
            resumeUrl: candidate.resumeUrl,
        };
    }

    throw new AppError("Candidate has no resume uploaded", 404, "NOT_FOUND");
};

export {
    uploadCandidateResume,
    getCandidateResume,
};
