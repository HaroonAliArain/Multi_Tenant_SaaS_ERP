import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { candidateSchema } from "../models/candidateModel.js";

import AppError from "../../../core/errors/appError.js";

const updateCandidateService = async ({
    tenantId, tenantConnection, candidateId, firstName, lastName, email, phone, address, resumeUrl, skills, experienceYears, education, source, notes
}) => {
    if (!mongoose.Types.ObjectId.isValid(candidateId)) {
        throw new AppError(
            "Invalid candidate ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Candidate = getTenantModel(tenantConnection, "Candidate", candidateSchema);

    const candidate = await Candidate.findOne({ _id: candidateId, tenantId });

    if (!candidate) {
        throw new AppError(
            "Candidate not found",
            404,
            "NOT_FOUND"
        );
    }

    if (email && email !== candidate.email) {
        const existingCandidate = await Candidate.findOne({ tenantId, email, _id: { $ne: candidateId }});

        if (existingCandidate) {
            throw new AppError(
                "Candidate with this email already exists",
                409,
                "CONFLICT"
            );
        }
    }

    if (firstName !== undefined) candidate.firstName = firstName;
    if (lastName !== undefined) candidate.lastName = lastName;
    if (email !== undefined) candidate.email = email;
    if (phone !== undefined) candidate.phone = phone;
    if (address !== undefined) candidate.address = address;
    if (resumeUrl !== undefined) candidate.resumeUrl = resumeUrl;
    if (skills !== undefined) candidate.skills = skills;
    if (experienceYears !== undefined) candidate.experienceYears = experienceYears;
    if (education !== undefined) candidate.education = education;
    if (source !== undefined) candidate.source = source;
    if (notes !== undefined) candidate.notes = notes;

    await candidate.save();

    return candidate;
};

export default updateCandidateService;