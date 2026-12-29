import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { purchaseOrderSchema } from "../models/purchaseOrderModel.js";
import { purchaseOrderItemSchema } from "../models/purchaseOrderItemModel.js";
import { supplierSchema } from "../models/supplierModel.js";
import { warehouseSchema } from "../models/warehouseModel.js";
import { productSchema } from "../models/productModel.js";

const updatePurchaseOrderService = async ({
    tenantId, tenantConnection, purchaseOrderId, supplierId, warehouseId, orderNumber, orderDate, expectedDate, status, subtotal, tax, discount, total, notes, items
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
    const Supplier = getTenantModel(tenantConnection, "Supplier", supplierSchema);
    const Warehouse = getTenantModel(tenantConnection, "Warehouse", warehouseSchema);
    const Product = getTenantModel(tenantConnection, "Product", productSchema);

    const purchaseOrder = await PurchaseOrder.findOne({ _id: purchaseOrderId, tenantId });

    if (!purchaseOrder) {
        throw new AppError(
            "Purchase order not found",
            404,
            "NOT_FOUND"
        );
    }

    if (supplierId) {
        if (!mongoose.Types.ObjectId.isValid(supplierId)) {
            throw new AppError(
                "Invalid supplier ID",
                400,
                "VALIDATION_ERROR"
            );
        }

        const supplier = await Supplier.findOne({ _id: supplierId, tenantId });

        if (!supplier) {
            throw new AppError(
                "Supplier not found",
                404,
                "NOT_FOUND"
            );
        }
    }

    if (warehouseId) {
        if (!mongoose.Types.ObjectId.isValid(warehouseId)) {
            throw new AppError(
                "Invalid warehouse ID",
                400,
                "VALIDATION_ERROR"
            );
        }

        const warehouse = await Warehouse.findOne({ _id: warehouseId, tenantId });

        if (!warehouse) {
            throw new AppError(
                "Warehouse not found",
                404,
                "NOT_FOUND"
            );
        }
    }

    if (orderNumber && orderNumber.trim() !== purchaseOrder.orderNumber) {
        const existingOrderNumber = await PurchaseOrder.findOne({
            tenantId,
            orderNumber: orderNumber.trim(),
            _id: { $ne: purchaseOrderId },
        });

        if (existingOrderNumber) {
            throw new AppError(
                "Purchase order with this order number already exists",
                409,
                "DUPLICATE_RESOURCE"
            );
        }
    }

    if (supplierId !== undefined) purchaseOrder.supplierId = supplierId;
    if (warehouseId !== undefined) purchaseOrder.warehouseId = warehouseId;
    if (orderNumber !== undefined) purchaseOrder.orderNumber = orderNumber.trim();
    if (orderDate !== undefined) purchaseOrder.orderDate = orderDate;
    if (expectedDate !== undefined) purchaseOrder.expectedDate = expectedDate;
    if (status !== undefined) purchaseOrder.status = status;
    if (notes !== undefined) purchaseOrder.notes = notes;

    let updatedItems = [];

    if (items && items.length > 0) {
        let calculatedSubtotal = 0;

        for (const item of items) {
            if (!mongoose.Types.ObjectId.isValid(item.productId)) {
                throw new AppError(
                    `Invalid product ID: ${item.productId}`,
                    400,
                    "VALIDATION_ERROR"
                );
            }

            const product = await Product.findOne({ _id: item.productId, tenantId });

            if (!product) {
                throw new AppError(
                    `Product not found: ${item.productId}`,
                    404,
                    "NOT_FOUND"
                );
            }

            calculatedSubtotal += item.quantity * item.unitCost;
        }

        purchaseOrder.subtotal = calculatedSubtotal;
        const currentTax = tax !== undefined ? tax : purchaseOrder.tax;
        const currentDiscount = discount !== undefined ? discount : purchaseOrder.discount;
        purchaseOrder.tax = currentTax;
        purchaseOrder.discount = currentDiscount;
        purchaseOrder.total = total !== undefined ? total : calculatedSubtotal + currentTax - currentDiscount;

        await PurchaseOrderItem.deleteMany({ tenantId, purchaseOrderId });

        const orderItemsToInsert = items.map((item) => ({
            tenantId,
            purchaseOrderId: purchaseOrder._id,
            productId: item.productId,
            quantity: item.quantity,
            unitCost: item.unitCost,
            total: item.quantity * item.unitCost,
        }));

        updatedItems = await PurchaseOrderItem.insertMany(orderItemsToInsert);
    } else {
        if (subtotal !== undefined) purchaseOrder.subtotal = subtotal;
        if (tax !== undefined) purchaseOrder.tax = tax;
        if (discount !== undefined) purchaseOrder.discount = discount;
        if (total !== undefined) purchaseOrder.total = total;

        updatedItems = await PurchaseOrderItem.find({ tenantId, purchaseOrderId });
    }

    await purchaseOrder.save();

    return {
        ...purchaseOrder.toObject(),
        items: updatedItems,
    };
};

export default updatePurchaseOrderService;
