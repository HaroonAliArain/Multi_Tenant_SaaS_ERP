import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateFollowUpStatusService from "../services/updateFollowUpStatusService.js";

const updateFollowUpStatusController = asyncHandler(async (req, res) => {
    const followUp = await updateFollowUpStatusService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        followUpId: req.params.id,
        status: req.body.status,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Follow-up status updated successfully",
        data: followUp,
    });
});

export default updateFollowUpStatusController;