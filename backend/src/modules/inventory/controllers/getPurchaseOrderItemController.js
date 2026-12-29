import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getPurchaseOrderItemService from "../services/getPurchaseOrderItemService.js";

const getPurchaseOrderItemController = asyncHandler(async (req, res) => {
    const item = await getPurchaseOrderItemService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        purchaseOrderItemId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Purchase order item retrieved successfully",
        data: item,
    });
});

export default getPurchaseOrderItemController;
