import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateInterviewStatusService from "../services/updateInterviewStatusService.js";

const updateInterviewStatusController = asyncHandler(async (req, res) => {
    const interview = await updateInterviewStatusService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        interviewId: req.params.id,
        status: req.body.status,
        feedback: req.body.feedback,
        rating: req.body.rating,
        notes: req.body.notes,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Interview status updated successfully",
        data: interview,
    });
});

export default updateInterviewStatusController;