import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getStockService from "../services/getStockService.js";

const getStockController = asyncHandler(async (req, res) => {
    const stock = await getStockService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        stockId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Stock retrieved successfully",
        data: stock,
    });
});

export default getStockController;
