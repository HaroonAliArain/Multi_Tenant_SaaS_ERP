import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { purchaseOrderItemSchema } from "../models/purchaseOrderItemModel.js";

const getPurchaseOrderItemService = async ({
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

    const item = await PurchaseOrderItem.findOne({ _id: purchaseOrderItemId, tenantId });

    if (!item) {
        throw new AppError(
            "Purchase order item not found",
            404,
            "NOT_FOUND"
        );
    }

    return item;
};

export default getPurchaseOrderItemService;
