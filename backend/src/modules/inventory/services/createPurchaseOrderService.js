import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { purchaseOrderSchema } from "../models/purchaseOrderModel.js";
import { purchaseOrderItemSchema } from "../models/purchaseOrderItemModel.js";
import { supplierSchema } from "../models/supplierModel.js";
import { warehouseSchema } from "../models/warehouseModel.js";
import { productSchema } from "../models/productModel.js";

import createNotificationService from "../../notifications/services/createNotificationService.js";

const createPurchaseOrderService = async ({
    tenantId, tenantConnection, supplierId, warehouseId, orderNumber, orderDate, expectedDate, status, subtotal, tax, discount, total, notes, items, createdBy
}) => {
    const PurchaseOrder = getTenantModel(tenantConnection, "PurchaseOrder", purchaseOrderSchema);
    const PurchaseOrderItem = getTenantModel(tenantConnection, "PurchaseOrderItem", purchaseOrderItemSchema);
    const Supplier = getTenantModel(tenantConnection, "Supplier", supplierSchema);
    const Warehouse = getTenantModel(tenantConnection, "Warehouse", warehouseSchema);
    const Product = getTenantModel(tenantConnection, "Product", productSchema);

    if (!mongoose.Types.ObjectId.isValid(supplierId)) {
        throw new AppError(
            "Invalid supplier ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    if (!mongoose.Types.ObjectId.isValid(warehouseId)) {
        throw new AppError(
            "Invalid warehouse ID",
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

    const warehouse = await Warehouse.findOne({ _id: warehouseId, tenantId });

    if (!warehouse) {
        throw new AppError(
            "Warehouse not found",
            404,
            "NOT_FOUND"
        );
    }

    const existingOrderNumber = await PurchaseOrder.findOne({ tenantId, orderNumber: orderNumber.trim() });

    if (existingOrderNumber) {
        throw new AppError(
            "Purchase order with this order number already exists",
            409,
            "DUPLICATE_RESOURCE"
        );
    }

    let calculatedSubtotal = subtotal || 0;

    if (items && items.length > 0) {
        calculatedSubtotal = 0;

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
    }

    const calculatedTax = tax || 0;
    const calculatedDiscount = discount || 0;
    const calculatedTotal = total !== undefined ? total : calculatedSubtotal + calculatedTax - calculatedDiscount;

    const purchaseOrder = await PurchaseOrder.create({
        tenantId,
        supplierId,
        warehouseId,
        orderNumber: orderNumber.trim(),
        orderDate: orderDate || new Date(),
        expectedDate: expectedDate || null,
        status: status || "draft",
        subtotal: calculatedSubtotal,
        tax: calculatedTax,
        discount: calculatedDiscount,
        total: calculatedTotal,
        notes,
        createdBy,
    });

    let createdItems = [];

    if (items && items.length > 0) {
        const orderItemsToInsert = items.map((item) => ({
            tenantId,
            purchaseOrderId: purchaseOrder._id,
            productId: item.productId,
            quantity: item.quantity,
            unitCost: item.unitCost,
            total: item.quantity * item.unitCost,
        }));

        createdItems = await PurchaseOrderItem.insertMany(orderItemsToInsert);
    }

    await createNotificationService({
        tenantId,
        tenantConnection,
        userId: createdBy,
        title: "New Purchase Order",
        message: `Purchase order "${purchaseOrder.orderNumber}" has been created.`,
        type: "system",
        referenceId: purchaseOrder._id,
        referenceType: "PurchaseOrder"
    });

    return { ...purchaseOrder.toObject(), items: createdItems };
};

export default createPurchaseOrderService;