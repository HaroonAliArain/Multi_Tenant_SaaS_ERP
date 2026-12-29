import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updatePurchaseOrderService from "../services/updatePurchaseOrderService.js";

const updatePurchaseOrderController = asyncHandler(async (req, res) => {
    const purchaseOrder = await updatePurchaseOrderService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        purchaseOrderId: req.params.id,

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
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Purchase order updated successfully",
        data: purchaseOrder,
    });
});

export default updatePurchaseOrderController;
