import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { stockSchema } from "../models/stockModel.js";
import { productSchema } from "../models/productModel.js";
import { warehouseSchema } from "../models/warehouseModel.js";

import createNotificationService from "../../notifications/services/createNotificationService.js";

const updateStockService = async ({
    tenantId, tenantConnection, stockId, quantity, reservedQuantity
}) => {
    if (!mongoose.Types.ObjectId.isValid(stockId)) {
        throw new AppError(
            "Invalid stock ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Stock = getTenantModel(tenantConnection, "Stock", stockSchema);
    const Product = getTenantModel(tenantConnection, "Product", productSchema);
    const Warehouse = getTenantModel(tenantConnection, "Warehouse", warehouseSchema);

    const stock = await Stock.findOne({ _id: stockId, tenantId });

    if (!stock) {
        throw new AppError(
            "Stock not found",
            404,
            "NOT_FOUND"
        );
    }

    const newQuantity = quantity !== undefined ? quantity : stock.quantity;
    const newReserved = reservedQuantity !== undefined ? reservedQuantity : stock.reservedQuantity;

    if (newReserved > newQuantity) {
        throw new AppError(
            "Reserved quantity cannot exceed total quantity",
            400,
            "VALIDATION_ERROR"
        );
    }

    const oldQuantity = stock.quantity;

    if (quantity !== undefined) {
        stock.quantity = quantity;
    }

    if (reservedQuantity !== undefined) {
        stock.reservedQuantity = reservedQuantity;
    }

    await stock.save();

    if (quantity !== undefined && oldQuantity > newQuantity) {
        const product = await Product.findOne({ _id: stock.productId, tenantId });
        const warehouse = await Warehouse.findOne({ _id: stock.warehouseId, tenantId });

        if (product && warehouse && warehouse.managerId && newQuantity <= product.lowStockAlert && oldQuantity > product.lowStockAlert) {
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
    }

    return stock;
};

export default updateStockService;