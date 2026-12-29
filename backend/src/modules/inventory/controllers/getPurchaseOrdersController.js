import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getPurchaseOrdersService from "../services/getPurchaseOrdersService.js";

const getPurchaseOrdersController = asyncHandler(async (req, res) => {
    const purchaseOrders = await getPurchaseOrdersService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Purchase orders retrieved successfully",
        data: purchaseOrders,
    });
});

export default getPurchaseOrdersController;
