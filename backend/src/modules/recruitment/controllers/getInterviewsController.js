import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getInterviewsService from "../services/getInterviewsService.js";

const getInterviewsController = asyncHandler(async (req, res) => {
    const interviews = await getInterviewsService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Interviews fetched successfully",
        data: interviews,
    });
});

export default getInterviewsController;