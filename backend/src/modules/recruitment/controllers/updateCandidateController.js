import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateCandidateService from "../services/updateCandidateService.js";

const updateCandidateController = asyncHandler(async (req, res) => {
    const candidate = await updateCandidateService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        candidateId: req.params.id,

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
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Candidate updated successfully",
        data: candidate,
    });
});

export default updateCandidateController;