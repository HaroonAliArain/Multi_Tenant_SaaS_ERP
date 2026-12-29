import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { stockSchema } from "../models/stockModel.js";
import { productSchema } from "../models/productModel.js";
import { warehouseSchema } from "../models/warehouseModel.js";

const createStockService = async ({
    tenantId, tenantConnection, productId, warehouseId, quantity, reservedQuantity
}) => {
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

    const existingStock = await Stock.findOne({ tenantId, productId, warehouseId });

    if (existingStock) {
        throw new AppError(
            "Stock record for this product and warehouse already exists",
            409,
            "DUPLICATE_RESOURCE"
        );
    }

    const initialQuantity = quantity || 0;
    const initialReserved = reservedQuantity || 0;

    if (initialReserved > initialQuantity) {
        throw new AppError(
            "Reserved quantity cannot exceed total quantity",
            400,
            "VALIDATION_ERROR"
        );
    }

    const stock = await Stock.create({
        tenantId,
        productId,
        warehouseId,
        quantity: initialQuantity,
        reservedQuantity: initialReserved,
    });

    return stock;
};

export default createStockService;
