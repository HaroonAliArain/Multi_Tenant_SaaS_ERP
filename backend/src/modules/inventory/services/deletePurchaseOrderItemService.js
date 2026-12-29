import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { purchaseOrderItemSchema } from "../models/purchaseOrderItemModel.js";
import { purchaseOrderSchema } from "../models/purchaseOrderModel.js";

const deletePurchaseOrderItemService = async ({
    tenantId, tenantConnection, purchaseOrderItemId
}) => {
    if (!mongoose.Types.ObjectId.isValid(purchaseOrderItemId)) {
        throw new AppError(
            "Invalid purchase order item ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const PurchaseOrderItem = getTenantModel(tenantConnection, "PurchaseOrderItem", purchaseOrderItemSchema);
    const PurchaseOrder = getTenantModel(tenantConnection, "PurchaseOrder", purchaseOrderSchema);

    const item = await PurchaseOrderItem.findOne({ _id: purchaseOrderItemId, tenantId });

    if (!item) {
        throw new AppError(
            "Purchase order item not found",
            404,
            "NOT_FOUND"
        );
    }

    const purchaseOrder = await PurchaseOrder.findOne({ _id: item.purchaseOrderId, tenantId });

    if (purchaseOrder && ["received", "cancelled"].includes(purchaseOrder.status)) {
        throw new AppError(
            `Cannot delete items from a purchase order with status "${purchaseOrder.status}"`,
            400,
            "INVALID_OPERATION"
        );
    }

    const purchaseOrderId = item.purchaseOrderId;

    await PurchaseOrderItem.deleteOne({ _id: purchaseOrderItemId, tenantId });

    if (purchaseOrder) {
        const allItems = await PurchaseOrderItem.find({ tenantId, purchaseOrderId });
        const newSubtotal = allItems.reduce((sum, it) => sum + it.total, 0);

        purchaseOrder.subtotal = newSubtotal;
        purchaseOrder.total = newSubtotal + purchaseOrder.tax - purchaseOrder.discount;
        await purchaseOrder.save();
    }

    return item;
};

export default deletePurchaseOrderItemService;
