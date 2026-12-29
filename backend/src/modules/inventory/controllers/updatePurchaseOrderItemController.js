import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updatePurchaseOrderItemService from "../services/updatePurchaseOrderItemService.js";

const updatePurchaseOrderItemController = asyncHandler(async (req, res) => {
    const item = await updatePurchaseOrderItemService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        purchaseOrderItemId: req.params.id,

        productId: req.body.productId,
        quantity: req.body.quantity,
        unitCost: req.body.unitCost,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Purchase order item updated successfully",
        data: item,
    });
});

export default updatePurchaseOrderItemController;
