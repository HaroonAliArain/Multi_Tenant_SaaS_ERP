import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getPurchaseOrderItemsService from "../services/getPurchaseOrderItemsService.js";

const getPurchaseOrderItemsController = asyncHandler(async (req, res) => {
    const items = await getPurchaseOrderItemsService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        purchaseOrderId: req.query.purchaseOrderId,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Purchase order items retrieved successfully",
        data: items,
    });
});

export default getPurchaseOrderItemsController;
