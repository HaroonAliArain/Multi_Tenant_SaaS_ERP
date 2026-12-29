import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import createStockService from "../services/createStockService.js";

const createStockController = asyncHandler(async (req, res) => {
    const stock = await createStockService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,

        productId: req.body.productId,
        warehouseId: req.body.warehouseId,
        quantity: req.body.quantity,
        reservedQuantity: req.body.reservedQuantity,
    });

    return sendSuccess(res, {
        statusCode: 201,
        message: "Stock created successfully",
        data: stock,
    });
});

export default createStockController;
