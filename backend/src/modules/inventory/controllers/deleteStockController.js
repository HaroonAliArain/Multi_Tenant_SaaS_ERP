import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import deleteStockService from "../services/deleteStockService.js";

const deleteStockController = asyncHandler(async (req, res) => {
    const stock = await deleteStockService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        stockId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Stock deleted successfully",
        data: stock,
    });
});

export default deleteStockController;
