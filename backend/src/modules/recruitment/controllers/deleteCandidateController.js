import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import deleteCandidateService from "../services/deleteCandidateService.js";

const deleteCandidateController = asyncHandler(async (req, res) => {
    const candidate = await deleteCandidateService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        candidateId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Candidate deleted successfully",
        data: candidate,
    });
});

export default deleteCandidateController;