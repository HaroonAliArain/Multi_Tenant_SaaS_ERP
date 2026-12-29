import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getDealService from "../services/getDealService.js";

const getDealController = asyncHandler(async (req, res) => {
    const deal = await getDealService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        dealId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Deal fetched successfully",
        data: deal,
    });
});

export default getDealController;