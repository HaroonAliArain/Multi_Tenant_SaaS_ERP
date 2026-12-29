import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { supplierSchema } from "../models/supplierModel.js";

const updateSupplierStatusService = async ({
    tenantId, tenantConnection, supplierId, isActive
}) => {
    if (!mongoose.Types.ObjectId.isValid(supplierId)) {
        throw new AppError(
            "Invalid supplier ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Supplier = getTenantModel(tenantConnection, "Supplier", supplierSchema);

    const supplier = await Supplier.findOne({ _id: supplierId, tenantId });

    if (!supplier) {
        throw new AppError(
            "Supplier not found",
            404,
            "NOT_FOUND"
        );
    }

    supplier.isActive = isActive;
    await supplier.save();

    return supplier;
};

export default updateSupplierStatusService;