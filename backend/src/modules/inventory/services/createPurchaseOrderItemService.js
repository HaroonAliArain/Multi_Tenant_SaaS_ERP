import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { purchaseOrderItemSchema } from "../models/purchaseOrderItemModel.js";
import { purchaseOrderSchema } from "../models/purchaseOrderModel.js";
import { productSchema } from "../models/productModel.js";

const createPurchaseOrderItemService = async ({
    tenantId, tenantConnection, purchaseOrderId, productId, quantity, unitCost
}) => {
    const PurchaseOrderItem = getTenantModel(tenantConnection, "PurchaseOrderItem", purchaseOrderItemSchema);
    const PurchaseOrder = getTenantModel(tenantConnection, "PurchaseOrder", purchaseOrderSchema);
    const Product = getTenantModel(tenantConnection, "Product", productSchema);

    if (!mongoose.Types.ObjectId.isValid(purchaseOrderId)) {
        throw new AppError(
            "Invalid purchase order ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    if (!mongoose.Types.ObjectId.isValid(productId)) {
        throw new AppError(
            "Invalid product ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const purchaseOrder = await PurchaseOrder.findOne({ _id: purchaseOrderId, tenantId });

    if (!purchaseOrder) {
        throw new AppError(
            "Purchase order not found",
            404,
            "NOT_FOUND"
        );
    }

    if (["received", "cancelled"].includes(purchaseOrder.status)) {
        throw new AppError(
            `Cannot add items to a purchase order with status "${purchaseOrder.status}"`,
            400,
            "INVALID_OPERATION"
        );
    }

    const product = await Product.findOne({ _id: productId, tenantId });

    if (!product) {
        throw new AppError(
            "Product not found",
            404,
            "NOT_FOUND"
        );
    }

    const total = quantity * unitCost;

    const purchaseOrderItem = await PurchaseOrderItem.create({
        tenantId,
        purchaseOrderId,
        productId,
        quantity,
        unitCost,
        total,
    });

    const allItems = await PurchaseOrderItem.find({ tenantId, purchaseOrderId });
    const newSubtotal = allItems.reduce((sum, item) => sum + item.total, 0);

    purchaseOrder.subtotal = newSubtotal;
    purchaseOrder.total = newSubtotal + purchaseOrder.tax - purchaseOrder.discount;
    await purchaseOrder.save();

    return purchaseOrderItem;
};

export default createPurchaseOrderItemService;
