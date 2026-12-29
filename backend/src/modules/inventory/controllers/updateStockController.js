import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateStockService from "../services/updateStockService.js";

const updateStockController = asyncHandler(async (req, res) => {
    const stock = await updateStockService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        stockId: req.params.id,

        quantity: req.body.quantity,
        reservedQuantity: req.body.reservedQuantity,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Stock updated successfully",
        data: stock,
    });
});

export default updateStockController;
