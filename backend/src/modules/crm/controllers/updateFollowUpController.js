import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateFollowUpService from "../services/updateFollowUpService.js";

const updateFollowUpController = asyncHandler(async (req, res) => {
    const followUp = await updateFollowUpService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        followUpId: req.params.id,
        customerId: req.body.customerId,
        dealId: req.body.dealId,
        assignedTo: req.body.assignedTo,
        type: req.body.type,
        subject: req.body.subject,
        description: req.body.description,
        scheduledAt: req.body.scheduledAt,
        notes: req.body.notes,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Follow-up updated successfully",
        data: followUp,
    });
});

export default updateFollowUpController;