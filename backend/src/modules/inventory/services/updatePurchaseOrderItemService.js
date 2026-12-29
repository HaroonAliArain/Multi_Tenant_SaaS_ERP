import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { purchaseOrderItemSchema } from "../models/purchaseOrderItemModel.js";
import { purchaseOrderSchema } from "../models/purchaseOrderModel.js";
import { productSchema } from "../models/productModel.js";

const updatePurchaseOrderItemService = async ({
    tenantId, tenantConnection, purchaseOrderItemId, productId, quantity, unitCost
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
    const Product = getTenantModel(tenantConnection, "Product", productSchema);

    const item = await PurchaseOrderItem.findOne({ _id: purchaseOrderItemId, tenantId });

    if (!item) {
        throw new AppError(
            "Purchase order item not found",
            404,
            "NOT_FOUND"
        );
    }

    const purchaseOrder = await PurchaseOrder.findOne({ _id: item.purchaseOrderId, tenantId });

    if (!purchaseOrder) {
        throw new AppError(
            "Purchase order not found",
            404,
            "NOT_FOUND"
        );
    }

    if (["received", "cancelled"].includes(purchaseOrder.status)) {
        throw new AppError(
            `Cannot modify items for a purchase order with status "${purchaseOrder.status}"`,
            400,
            "INVALID_OPERATION"
        );
    }

    if (productId) {
        if (!mongoose.Types.ObjectId.isValid(productId)) {
            throw new AppError(
                "Invalid product ID",
                400,
                "VALIDATION_ERROR"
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

        item.productId = productId;
    }

    const newQuantity = quantity !== undefined ? quantity : item.quantity;
    const newUnitCost = unitCost !== undefined ? unitCost : item.unitCost;

    item.quantity = newQuantity;
    item.unitCost = newUnitCost;
    item.total = newQuantity * newUnitCost;

    await item.save();

    const allItems = await PurchaseOrderItem.find({ tenantId, purchaseOrderId: item.purchaseOrderId });
    const newSubtotal = allItems.reduce((sum, it) => sum + it.total, 0);

    purchaseOrder.subtotal = newSubtotal;
    purchaseOrder.total = newSubtotal + purchaseOrder.tax - purchaseOrder.discount;
    await purchaseOrder.save();

    return item;
};

export default updatePurchaseOrderItemService;
