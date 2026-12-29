import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateCandidateStatusService from "../services/updateCandidateStatusService.js";

const updateCandidateStatusController = asyncHandler(async (req, res) => {
    const candidate = await updateCandidateStatusService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        candidateId: req.params.id,
        status: req.body.status,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Candidate status updated successfully",
        data: candidate,
    });
});

export default updateCandidateStatusController;