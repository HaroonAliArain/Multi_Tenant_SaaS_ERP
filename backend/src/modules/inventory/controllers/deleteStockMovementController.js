import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import deleteStockMovementService from "../services/deleteStockMovementService.js";

const deleteStockMovementController = asyncHandler(async (req, res) => {
    const stockMovement = await deleteStockMovementService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        stockMovementId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Stock movement deleted successfully",
        data: stockMovement,
    });
});

export default deleteStockMovementController;
