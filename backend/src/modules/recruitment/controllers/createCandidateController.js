import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import createCandidateService from "../services/createCandidateService.js";

const createCandidateController = asyncHandler(async (req, res) => {
    const candidate = await createCandidateService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        firstName: req.body.firstName,
        lastName: req.body.lastName,
        email: req.body.email,
        phone: req.body.phone,
        address: req.body.address,
        resumeUrl: req.body.resumeUrl,
        skills: req.body.skills,
        experienceYears: req.body.experienceYears,
        education: req.body.education,
        source: req.body.source,
        notes: req.body.notes,
        status: req.body.status,
    });

    return sendSuccess(res, {
        statusCode: 201,
        message: "Candidate created successfully",
        data: candidate,
    });
});

export default createCandidateController;