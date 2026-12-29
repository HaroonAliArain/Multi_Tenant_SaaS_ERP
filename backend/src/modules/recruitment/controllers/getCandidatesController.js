import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getCandidatesService from "../services/getCandidatesService.js";

const getCandidatesController = asyncHandler(async (req, res) => {
    const candidates = await getCandidatesService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Candidates fetched successfully",
        data: candidates,
    });
});

export default getCandidatesController;