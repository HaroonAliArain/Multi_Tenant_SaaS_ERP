import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { purchaseOrderItemSchema } from "../models/purchaseOrderItemModel.js";

const getPurchaseOrderItemsService = async ({
    tenantId, tenantConnection, purchaseOrderId
}) => {
    const filter = { tenantId };

    if (purchaseOrderId) {
        if (!mongoose.Types.ObjectId.isValid(purchaseOrderId)) {
            throw new AppError(
                "Invalid purchase order ID",
                400,
                "VALIDATION_ERROR"
            );
        }

        filter.purchaseOrderId = purchaseOrderId;
    }

    const PurchaseOrderItem = getTenantModel(tenantConnection, "PurchaseOrderItem", purchaseOrderItemSchema);

    const items = await PurchaseOrderItem.find(filter)
        .sort({ createdAt: -1 });

    return items;
};

export default getPurchaseOrderItemsService;
