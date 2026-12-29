import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import deleteInterviewService from "../services/deleteInterviewService.js";

const deleteInterviewController = asyncHandler(async (req, res) => {
    const interview = await deleteInterviewService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        interviewId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Interview deleted successfully",
        data: interview,
    });
});

export default deleteInterviewController;