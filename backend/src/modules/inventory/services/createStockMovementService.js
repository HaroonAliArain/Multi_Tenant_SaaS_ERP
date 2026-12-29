import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { stockMovementSchema } from "../models/stockMovementModel.js";
import { stockSchema } from "../models/stockModel.js";
import { productSchema } from "../models/productModel.js";
import { warehouseSchema } from "../models/warehouseModel.js";

import createNotificationService from "../../notifications/services/createNotificationService.js";

const createStockMovementService = async ({
    tenantId, tenantConnection, productId, warehouseId, type, quantity, referenceType, referenceId, notes, createdBy
}) => {
    const StockMovement = getTenantModel(tenantConnection, "StockMovement", stockMovementSchema);
    const Stock = getTenantModel(tenantConnection, "Stock", stockSchema);
    const Product = getTenantModel(tenantConnection, "Product", productSchema);
    const Warehouse = getTenantModel(tenantConnection, "Warehouse", warehouseSchema);

    if (!mongoose.Types.ObjectId.isValid(productId)) {
        throw new AppError(
            "Invalid product ID",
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

    if (referenceId && !mongoose.Types.ObjectId.isValid(referenceId)) {
        throw new AppError(
            "Invalid reference ID",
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

    const warehouse = await Warehouse.findOne({ _id: warehouseId, tenantId });

    if (!warehouse) {
        throw new AppError(
            "Warehouse not found",
            404,
            "NOT_FOUND"
        );
    }

    let stock = await Stock.findOne({ tenantId, productId, warehouseId });

    const oldQuantity = stock ? stock.quantity : 0;

    if (["purchase", "return", "transfer_in"].includes(type)) {
        if (!stock) {
            stock = await Stock.create({
                tenantId,
                productId,
                warehouseId,
                quantity,
                reservedQuantity: 0,
            });

        } else {
            stock.quantity += quantity;
            await stock.save();
        }

    } else if (["sale", "transfer_out"].includes(type)) {
        if (!stock || stock.quantity < quantity) {
            throw new AppError(
                "Insufficient stock for this movement",
                400,
                "INSUFFICIENT_STOCK"
            );
        }

        stock.quantity -= quantity;
        await stock.save();

    } else if (type === "adjustment") {
        if (!stock) {
            stock = await Stock.create({
                tenantId,
                productId,
                warehouseId,
                quantity,
                reservedQuantity: 0,
            });

        } else {
            stock.quantity = quantity;
            await stock.save();
        }
    }

    const newQuantity = stock.quantity;

    const stockMovement = await StockMovement.create({
        tenantId,
        productId,
        warehouseId,
        type,
        quantity,
        referenceType,
        referenceId: referenceId || null,
        notes,
        createdBy,
    });

    if (
        oldQuantity > product.lowStockAlert &&
        newQuantity <= product.lowStockAlert &&
        warehouse.managerId
    ) {
        await createNotificationService({
            tenantId,
            tenantConnection,
            userId: warehouse.managerId,
            title: "Low Stock Alert",
            message: `Product "${product.name}" is low in stock at warehouse "${warehouse.name}". Current quantity: ${newQuantity}.`,
            type: "system",
            referenceId: stock._id,
            referenceType: "Stock"
        });
    }

    return stockMovement;
};

export default createStockMovementService;