import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import deletePurchaseOrderService from "../services/deletePurchaseOrderService.js";

const deletePurchaseOrderController = asyncHandler(async (req, res) => {
    const purchaseOrder = await deletePurchaseOrderService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        purchaseOrderId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Purchase order deleted successfully",
        data: purchaseOrder,
    });
});

export default deletePurchaseOrderController;
