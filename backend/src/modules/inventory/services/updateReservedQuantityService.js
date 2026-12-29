import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { stockSchema } from "../models/stockModel.js";

const updateReservedQuantityService = async ({
    tenantId, tenantConnection, stockId, reservedQuantity
}) => {
    if (!mongoose.Types.ObjectId.isValid(stockId)) {
        throw new AppError(
            "Invalid stock ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Stock = getTenantModel(tenantConnection, "Stock", stockSchema);

    const stock = await Stock.findOne({ _id: stockId, tenantId });

    if (!stock) {
        throw new AppError(
            "Stock not found",
            404,
            "NOT_FOUND"
        );
    }

    if (reservedQuantity > stock.quantity) {
        throw new AppError(
            "Reserved quantity cannot exceed total quantity",
            400,
            "VALIDATION_ERROR"
        );
    }

    stock.reservedQuantity = reservedQuantity;
    await stock.save();

    return stock;
};

export default updateReservedQuantityService;
