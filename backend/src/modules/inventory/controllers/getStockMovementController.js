import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getStockMovementService from "../services/getStockMovementService.js";

const getStockMovementController = asyncHandler(async (req, res) => {
    const stockMovement = await getStockMovementService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        stockMovementId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Stock movement retrieved successfully",
        data: stockMovement,
    });
});

export default getStockMovementController;
