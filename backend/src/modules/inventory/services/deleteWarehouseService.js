import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { warehouseSchema } from "../models/warehouseModel.js";
import { productSchema } from "../models/productModel.js";

const deleteWarehouseService = async ({
    tenantId, tenantConnection, warehouseId
}) => {
    if (!mongoose.Types.ObjectId.isValid(warehouseId)) {
        throw new AppError(
            "Invalid warehouse ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Warehouse = getTenantModel(tenantConnection, "Warehouse", warehouseSchema);
    const Product = getTenantModel(tenantConnection, "Product", productSchema);

    const warehouse = await Warehouse.findOne({ _id: warehouseId, tenantId });

    if (!warehouse) {
        throw new AppError(
            "Warehouse not found",
            404,
            "NOT_FOUND"
        );
    }

    const productUsingWarehouse = await Product.findOne({ tenantId, warehouseId });

    if (productUsingWarehouse) {
        throw new AppError(
            "Warehouse cannot be deleted because it is being used by a product",
            409,
            "RESOURCE_IN_USE"
        );
    }

    await Warehouse.deleteOne({ _id: warehouseId, tenantId });

    return warehouse;
};

export default deleteWarehouseService;