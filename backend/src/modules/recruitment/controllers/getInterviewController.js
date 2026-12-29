import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getInterviewService from "../services/getInterviewService.js";

const getInterviewController = asyncHandler(async (req, res) => {
    const interview = await getInterviewService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        interviewId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Interview fetched successfully",
        data: interview,
    });
});

export default getInterviewController;