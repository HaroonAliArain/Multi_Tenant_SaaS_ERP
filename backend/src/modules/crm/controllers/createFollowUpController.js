import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import createFollowUpService from "../services/createFollowUpService.js";

const createFollowUpController = asyncHandler(async (req, res) => {
    const followUp = await createFollowUpService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,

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
        statusCode: 201,
        message: "Follow-up created successfully",
        data: followUp,
    });
});

export default createFollowUpController;