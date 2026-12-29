import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import createStockMovementService from "../services/createStockMovementService.js";

const createStockMovementController = asyncHandler(async (req, res) => {
    const stockMovement = await createStockMovementService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,

        productId: req.body.productId,
        warehouseId: req.body.warehouseId,
        type: req.body.type,
        quantity: req.body.quantity,
        referenceType: req.body.referenceType,
        referenceId: req.body.referenceId,
        notes: req.body.notes,
        createdBy: req.user.userId,
    });

    return sendSuccess(res, {
        statusCode: 201,
        message: "Stock movement created successfully",
        data: stockMovement,
    });
});

export default createStockMovementController;
