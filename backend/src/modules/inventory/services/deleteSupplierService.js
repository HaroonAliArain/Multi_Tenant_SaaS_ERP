import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { supplierSchema } from "../models/supplierModel.js";
import { productSchema } from "../models/productModel.js";

const deleteSupplierService = async ({
    tenantId, tenantConnection, supplierId
}) => {
    if (!mongoose.Types.ObjectId.isValid(supplierId)) {
        throw new AppError(
            "Invalid supplier ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Supplier = getTenantModel(tenantConnection, "Supplier", supplierSchema);
    const Product = getTenantModel(tenantConnection, "Product", productSchema);

    const supplier = await Supplier.findOne({ _id: supplierId, tenantId });

    if (!supplier) {
        throw new AppError(
            "Supplier not found",
            404,
            "NOT_FOUND"
        );
    }

    const productUsingSupplier = await Product.findOne({ tenantId, supplierId });

    if (productUsingSupplier) {
        throw new AppError(
            "Supplier cannot be deleted because it is being used by a product",
            409,
            "RESOURCE_IN_USE"
        );
    }

    await Supplier.deleteOne({ _id: supplierId, tenantId });

    return supplier;
};

export default deleteSupplierService;