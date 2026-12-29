import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { supplierSchema } from "../models/supplierModel.js";

const createSupplierService = async ({
    tenantId, tenantConnection, name, email, phone, company, address, contactPerson, isActive
}) => {
    const Supplier = getTenantModel(tenantConnection, "Supplier", supplierSchema);

    const existingName = await Supplier.findOne({ tenantId, name });

    if (existingName) {
        throw new AppError(
            "Supplier with this name already exists",
            409,
            "DUPLICATE_RESOURCE"
        );
    }

    if (email) {
        const existingEmail = await Supplier.findOne({ tenantId, email: email.toLowerCase() });

        if (existingEmail) {
            throw new AppError(
                "Supplier with this email already exists",
                409,
                "DUPLICATE_RESOURCE"
            );
        }
    }

    const supplier = await Supplier.create({
        tenantId,
        name,
        email: email ? email.toLowerCase() : null,
        phone,
        company,
        address,
        contactPerson,
        isActive,
    });

    return supplier;
};

export default createSupplierService;