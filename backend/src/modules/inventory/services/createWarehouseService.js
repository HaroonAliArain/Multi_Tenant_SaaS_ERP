import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { warehouseSchema } from "../models/warehouseModel.js";
import { userSchema } from "../../users/models/userModel.js";

import createNotificationService from "../../notifications/services/createNotificationService.js";

const createWarehouseService = async ({
    tenantId, tenantConnection, name, code, address, managerId, isActive
}) => {
    const Warehouse = getTenantModel(tenantConnection, "Warehouse", warehouseSchema);
    const User = getTenantModel(tenantConnection, "User", userSchema);

    if (managerId) {
        if (!mongoose.Types.ObjectId.isValid(managerId)) {
            throw new AppError(
                "Invalid manager ID",
                400,
                "VALIDATION_ERROR"
            );
        }

        const manager = await User.findOne({ _id: managerId, tenantId });

        if (!manager) {
            throw new AppError(
                "Manager not found",
                404,
                "NOT_FOUND"
            );
        }
    }

    const existingCode = await Warehouse.findOne({ tenantId, code: code.toUpperCase() });

    if (existingCode) {
        throw new AppError(
            "Warehouse with this code already exists",
            409,
            "DUPLICATE_RESOURCE"
        );
    }

    const existingName = await Warehouse.findOne({ tenantId, name });

    if (existingName) {
        throw new AppError(
            "Warehouse with this name already exists",
            409,
            "DUPLICATE_RESOURCE"
        );
    }

    const warehouse = await Warehouse.create({
        tenantId,
        name,
        code: code.toUpperCase(),
        address,
        managerId: managerId || null,
        isActive,
    });

    if (managerId) {
        await createNotificationService({
            tenantId,
            tenantConnection,
            userId: managerId,
            title: "Warehouse Assigned",
            message: `You have been assigned as the manager of warehouse: ${warehouse.name}.`,
            type: "system",
            referenceId: warehouse._id,
            referenceType: "Warehouse"
        });
    }

    return warehouse;
};

export default createWarehouseService;