import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateInterviewService from "../services/updateInterviewService.js";

const updateInterviewController = asyncHandler(async (req, res) => {
    const interview = await updateInterviewService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        interviewId: req.params.id,
        applicationId: req.body.applicationId,
        interviewerId: req.body.interviewerId,
        type: req.body.type,
        scheduledAt: req.body.scheduledAt,
        duration: req.body.duration,
        location: req.body.location,
        meetingLink: req.body.meetingLink,
        feedback: req.body.feedback,
        rating: req.body.rating,
        notes: req.body.notes,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Interview updated successfully",
        data: interview,
    });
});

export default updateInterviewController;