import getTenantModel from "../../../core/utils/getTenantModel.js";

import { candidateSchema } from "../models/candidateModel.js";

import AppError from "../../../core/errors/appError.js";

const createCandidateService = async ({
    tenantId, tenantConnection, firstName, lastName, email, phone, address, resumeUrl, skills, experienceYears, education, source, notes, status
}) => {
    const Candidate = getTenantModel(tenantConnection, "Candidate", candidateSchema);

    const existingCandidate = await Candidate.findOne({ tenantId, email });

    if (existingCandidate) {
        throw new AppError(
            "Candidate with this email already exists",
            409,
            "CONFLICT"
        );
    }

    const candidate = await Candidate.create({
        tenantId,
        firstName,
        lastName,
        email,
        phone,
        address,
        resumeUrl,
        skills,
        experienceYears,
        education,
        source,
        notes,
        status,
    });

    return candidate;
};

export default createCandidateService;