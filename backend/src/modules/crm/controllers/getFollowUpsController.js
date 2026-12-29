import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getFollowUpsService from "../services/getFollowUpsService.js";

const getFollowUpsController = asyncHandler(async (req, res) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;

    const result = await getFollowUpsService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        page,
        limit,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Follow-ups fetched successfully",
        data: result,
    });
});

export default getFollowUpsController;