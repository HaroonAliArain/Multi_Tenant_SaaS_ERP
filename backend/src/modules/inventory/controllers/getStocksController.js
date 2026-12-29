import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getStocksService from "../services/getStocksService.js";

const getStocksController = asyncHandler(async (req, res) => {
    const stocks = await getStocksService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Stocks retrieved successfully",
        data: stocks,
    });
});

export default getStocksController;
