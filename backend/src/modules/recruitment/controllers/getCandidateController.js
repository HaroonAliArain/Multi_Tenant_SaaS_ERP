import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getCandidateService from "../services/getCandidateService.js";

const getCandidateController = asyncHandler(async (req, res) => {
    const candidate = await getCandidateService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        candidateId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Candidate fetched successfully",
        data: candidate,
    });
});

export default getCandidateController;