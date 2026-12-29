import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import createInterviewService from "../services/createInterviewService.js";

const createInterviewController = asyncHandler(async (req, res) => {
    const interview = await createInterviewService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        applicationId: req.body.applicationId,
        interviewerId: req.body.interviewerId,
        type: req.body.type,
        scheduledAt: req.body.scheduledAt,
        duration: req.body.duration,
        location: req.body.location,
        meetingLink: req.body.meetingLink,
        status: req.body.status,
        feedback: req.body.feedback,
        rating: req.body.rating,
        notes: req.body.notes,
    });

    return sendSuccess(res, {
        statusCode: 201,
        message: "Interview created successfully",
        data: interview,
    });
});

export default createInterviewController;