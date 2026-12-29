import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { warehouseSchema } from "../models/warehouseModel.js";
import { userSchema } from "../../users/models/userModel.js";

import createNotificationService from "../../notifications/services/createNotificationService.js";

const updateWarehouseService = async ({
    tenantId, tenantConnection, warehouseId, name, code, address, managerId, isActive
}) => {
    if (!mongoose.Types.ObjectId.isValid(warehouseId)) {
        throw new AppError(
            "Invalid warehouse ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Warehouse = getTenantModel(tenantConnection, "Warehouse", warehouseSchema);
    const User = getTenantModel(tenantConnection, "User", userSchema);

    const warehouse = await Warehouse.findOne({ _id: warehouseId, tenantId });

    if (!warehouse) {
        throw new AppError(
            "Warehouse not found",
            404,
            "NOT_FOUND"
        );
    }

    const oldManagerId = warehouse.managerId?.toString();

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

    if (code && code.toUpperCase() !== warehouse.code) {
        const existingCode = await Warehouse.findOne({ tenantId, code: code.toUpperCase(), _id: { $ne: warehouseId } });

        if (existingCode) {
            throw new AppError(
                "Warehouse with this code already exists",
                409,
                "DUPLICATE_RESOURCE"
            );
        }
    }

    if (name && name !== warehouse.name) {
        const existingName = await Warehouse.findOne({ tenantId, name, _id: { $ne: warehouseId } });

        if (existingName) {
            throw new AppError(
                "Warehouse with this name already exists",
                409,
                "DUPLICATE_RESOURCE"
            );
        }
    }

    if (name !== undefined) {
        warehouse.name = name;
    }

    if (code !== undefined) {
        warehouse.code = code.toUpperCase();
    }

    if (address !== undefined) {
        warehouse.address = address;
    }

    if (managerId !== undefined) {
        warehouse.managerId = managerId || null;
    }

    if (isActive !== undefined) {
        warehouse.isActive = isActive;
    }

    await warehouse.save();

    if (managerId !== undefined && managerId && oldManagerId !== managerId.toString()) {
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

export default updateWarehouseService;