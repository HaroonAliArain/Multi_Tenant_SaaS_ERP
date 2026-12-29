import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import deletePurchaseOrderItemService from "../services/deletePurchaseOrderItemService.js";

const deletePurchaseOrderItemController = asyncHandler(async (req, res) => {
    const item = await deletePurchaseOrderItemService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        purchaseOrderItemId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Purchase order item deleted successfully",
        data: item,
    });
});

export default deletePurchaseOrderItemController;
