import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getFollowUpService from "../services/getFollowUpService.js";

const getFollowUpController = asyncHandler(async (req, res) => {
    const followUp = await getFollowUpService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        followUpId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Follow-up fetched successfully",
        data: followUp,
    });
});

export default getFollowUpController;