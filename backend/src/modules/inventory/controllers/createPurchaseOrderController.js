import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import createPurchaseOrderService from "../services/createPurchaseOrderService.js";

const createPurchaseOrderController = asyncHandler(async (req, res) => {
    const purchaseOrder = await createPurchaseOrderService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,

        supplierId: req.body.supplierId,
        warehouseId: req.body.warehouseId,
        orderNumber: req.body.orderNumber,
        orderDate: req.body.orderDate,
        expectedDate: req.body.expectedDate,
        status: req.body.status,
        subtotal: req.body.subtotal,
        tax: req.body.tax,
        discount: req.body.discount,
        total: req.body.total,
        notes: req.body.notes,
        items: req.body.items,
        createdBy: req.user.userId,
    });

    return sendSuccess(res, {
        statusCode: 201,
        message: "Purchase order created successfully",
        data: purchaseOrder,
    });
});

export default createPurchaseOrderController;
