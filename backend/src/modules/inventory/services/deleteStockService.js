import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { stockSchema } from "../models/stockModel.js";

const deleteStockService = async ({
    tenantId, tenantConnection, stockId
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

    await Stock.deleteOne({ _id: stockId, tenantId });

    return stock;
};

export default deleteStockService;
