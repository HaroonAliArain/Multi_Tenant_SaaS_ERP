import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import createPurchaseOrderItemService from "../services/createPurchaseOrderItemService.js";

const createPurchaseOrderItemController = asyncHandler(async (req, res) => {
    const purchaseOrderItem = await createPurchaseOrderItemService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,

        purchaseOrderId: req.body.purchaseOrderId,
        productId: req.body.productId,
        quantity: req.body.quantity,
        unitCost: req.body.unitCost,
    });

    return sendSuccess(res, {
        statusCode: 201,
        message: "Purchase order item created successfully",
        data: purchaseOrderItem,
    });
});

export default createPurchaseOrderItemController;
