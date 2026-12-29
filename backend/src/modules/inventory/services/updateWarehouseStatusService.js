import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { warehouseSchema } from "../models/warehouseModel.js";

const updateWarehouseStatusService = async ({
    tenantId, tenantConnection, warehouseId, isActive
}) => {
    if (!mongoose.Types.ObjectId.isValid(warehouseId)) {
        throw new AppError(
            "Invalid warehouse ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Warehouse = getTenantModel(tenantConnection, "Warehouse", warehouseSchema);

    const warehouse = await Warehouse.findOne({ _id: warehouseId, tenantId });

    if (!warehouse) {
        throw new AppError(
            "Warehouse not found",
            404,
            "NOT_FOUND"
        );
    }

    warehouse.isActive = isActive;
    await warehouse.save();

    return warehouse;
};

export default updateWarehouseStatusService;