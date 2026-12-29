import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getDealsService from "../services/getDealsService.js";

const getDealsController = asyncHandler(async (req, res) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;

    const result = await getDealsService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        page,
        limit,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Deals fetched successfully",
        data: result,
    });
});

export default getDealsController;