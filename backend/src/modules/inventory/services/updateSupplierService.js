import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { supplierSchema } from "../models/supplierModel.js";

const updateSupplierService = async ({
    tenantId, tenantConnection, supplierId, name, email, phone, company, address, contactPerson, isActive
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

    if (name && name !== supplier.name) {
        const existingName = await Supplier.findOne({ tenantId, name, _id: { $ne: supplierId } });

        if (existingName) {
            throw new AppError(
                "Supplier with this name already exists",
                409,
                "DUPLICATE_RESOURCE"
            );
        }
    }

    if (email && email.toLowerCase() !== supplier.email) {
        const existingEmail = await Supplier.findOne({ tenantId, email: email.toLowerCase(), _id: { $ne: supplierId } });

        if (existingEmail) {
            throw new AppError(
                "Supplier with this email already exists",
                409,
                "DUPLICATE_RESOURCE"
            );
        }
    }

    if (name !== undefined) {
        supplier.name = name;
    }

    if (email !== undefined) {
        supplier.email = email ? email.toLowerCase() : null;
    }

    if (phone !== undefined) {
        supplier.phone = phone;
    }

    if (company !== undefined) {
        supplier.company = company;
    }

    if (address !== undefined) {
        supplier.address = address;
    }

    if (contactPerson !== undefined) {
        supplier.contactPerson = contactPerson;
    }

    if (isActive !== undefined) {
        supplier.isActive = isActive;
    }

    await supplier.save();

    return supplier;
};

export default updateSupplierService;