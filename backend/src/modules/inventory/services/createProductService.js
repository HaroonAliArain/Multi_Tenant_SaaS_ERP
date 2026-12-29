import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { productSchema } from "../models/productModel.js";
import { categorySchema } from "../models/categoryModel.js";
import { warehouseSchema } from "../models/warehouseModel.js";
import { supplierSchema } from "../models/supplierModel.js";

const createProductService = async ({
    tenantId, tenantConnection, name, description, sku, categoryId, warehouseId, supplierId, unitPrice, costPrice, quantity, lowStockAlert, unit, images, isActive
}) => {
    const Product = getTenantModel(tenantConnection, "Product", productSchema);
    const Category = getTenantModel(tenantConnection, "Category", categorySchema);
    const Warehouse = getTenantModel(tenantConnection, "Warehouse", warehouseSchema);
    const Supplier = getTenantModel(tenantConnection, "Supplier", supplierSchema);

    if (!mongoose.Types.ObjectId.isValid(categoryId)) {
        throw new AppError(
            "Invalid category ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    if (!mongoose.Types.ObjectId.isValid(warehouseId)) {
        throw new AppError(
            "Invalid warehouse ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    if (!mongoose.Types.ObjectId.isValid(supplierId)) {
        throw new AppError(
            "Invalid supplier ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const category = await Category.findOne({ _id: categoryId, tenantId });

    if (!category) {
        throw new AppError(
            "Category not found",
            404,
            "NOT_FOUND"
        );
    }

    const warehouse = await Warehouse.findOne({ _id: warehouseId, tenantId });

    if (!warehouse) {
        throw new AppError(
            "Warehouse not found",
            404,
            "NOT_FOUND"
        );
    }

    const supplier = await Supplier.findOne({ _id: supplierId, tenantId });

    if (!supplier) {
        throw new AppError(
            "Supplier not found",
            404,
            "NOT_FOUND"
        );
    }

    const existingSku = await Product.findOne({ tenantId, sku: sku.toUpperCase() });

    if (existingSku) {
        throw new AppError(
            "Product with this SKU already exists",
            409,
            "DUPLICATE_RESOURCE"
        );
    }

    const product = await Product.create({
        tenantId,
        name,
        description,
        sku: sku.toUpperCase(),
        categoryId,
        warehouseId,
        supplierId,
        unitPrice,
        costPrice,
        quantity: quantity || 0,
        lowStockAlert: lowStockAlert || 0,
        unit,
        images: images || [],
        isActive,
    });

    return product;
};

export default createProductService;
