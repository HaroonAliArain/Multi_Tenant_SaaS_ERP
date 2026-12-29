import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import deleteDealService from "../services/deleteDealService.js";

const deleteDealController = asyncHandler(async (req, res) => {
    const deal = await deleteDealService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        dealId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Deal deleted successfully",
        data: deal,
    });
});

export default deleteDealController;