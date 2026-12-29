import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { stockMovementSchema } from "../models/stockMovementModel.js";

const deleteStockMovementService = async ({
    tenantId, tenantConnection, stockMovementId
}) => {
    if (!mongoose.Types.ObjectId.isValid(stockMovementId)) {
        throw new AppError(
            "Invalid stock movement ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const StockMovement = getTenantModel(tenantConnection, "StockMovement", stockMovementSchema);

    const stockMovement = await StockMovement.findOne({ _id: stockMovementId, tenantId });

    if (!stockMovement) {
        throw new AppError(
            "Stock movement not found",
            404,
            "NOT_FOUND"
        );
    }

    await StockMovement.deleteOne({ _id: stockMovementId, tenantId });

    return stockMovement;
};

export default deleteStockMovementService;
