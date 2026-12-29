import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import deleteFollowUpService from "../services/deleteFollowUpService.js";

const deleteFollowUpController = asyncHandler(async (req, res) => {
    const followUp = await deleteFollowUpService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        followUpId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Follow-up deleted successfully",
        data: followUp,
    });
});

export default deleteFollowUpController;