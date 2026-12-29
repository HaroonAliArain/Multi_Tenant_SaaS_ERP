import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { purchaseOrderSchema } from "../models/purchaseOrderModel.js";
import { purchaseOrderItemSchema } from "../models/purchaseOrderItemModel.js";

const deletePurchaseOrderService = async ({
    tenantId, tenantConnection, purchaseOrderId
}) => {
    if (!mongoose.Types.ObjectId.isValid(purchaseOrderId)) {
        throw new AppError(
            "Invalid purchase order ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const PurchaseOrder = getTenantModel(tenantConnection, "PurchaseOrder", purchaseOrderSchema);
    const PurchaseOrderItem = getTenantModel(tenantConnection, "PurchaseOrderItem", purchaseOrderItemSchema);

    const purchaseOrder = await PurchaseOrder.findOne({ _id: purchaseOrderId, tenantId });

    if (!purchaseOrder) {
        throw new AppError(
            "Purchase order not found",
            404,
            "NOT_FOUND"
        );
    }

    await PurchaseOrderItem.deleteMany({ tenantId, purchaseOrderId });
    await PurchaseOrder.deleteOne({ _id: purchaseOrderId, tenantId });

    return purchaseOrder;
};

export default deletePurchaseOrderService;
