import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updatePurchaseOrderStatusService from "../services/updatePurchaseOrderStatusService.js";

const updatePurchaseOrderStatusController = asyncHandler(async (req, res) => {
    const purchaseOrder = await updatePurchaseOrderStatusService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        purchaseOrderId: req.params.id,
        status: req.body.status,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Purchase order status updated successfully",
        data: purchaseOrder,
    });
});

export default updatePurchaseOrderStatusController;
