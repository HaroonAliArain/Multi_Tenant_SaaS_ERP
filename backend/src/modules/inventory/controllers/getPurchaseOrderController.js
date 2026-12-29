import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getPurchaseOrderService from "../services/getPurchaseOrderService.js";

const getPurchaseOrderController = asyncHandler(async (req, res) => {
    const purchaseOrder = await getPurchaseOrderService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        purchaseOrderId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Purchase order retrieved successfully",
        data: purchaseOrder,
    });
});

export default getPurchaseOrderController;
