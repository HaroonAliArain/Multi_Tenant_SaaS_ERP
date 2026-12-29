import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { productSchema } from "../models/productModel.js";
import { categorySchema } from "../models/categoryModel.js";
import { warehouseSchema } from "../models/warehouseModel.js";
import { supplierSchema } from "../models/supplierModel.js";

const updateProductService = async ({
    tenantId, tenantConnection, productId, name, description, sku, categoryId, warehouseId, supplierId, unitPrice, costPrice, quantity, lowStockAlert, unit, images, isActive
}) => {
    if (!mongoose.Types.ObjectId.isValid(productId)) {
        throw new AppError(
            "Invalid product ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Product = getTenantModel(tenantConnection, "Product", productSchema);
    const Category = getTenantModel(tenantConnection, "Category", categorySchema);
    const Warehouse = getTenantModel(tenantConnection, "Warehouse", warehouseSchema);
    const Supplier = getTenantModel(tenantConnection, "Supplier", supplierSchema);

    const product = await Product.findOne({ _id: productId, tenantId });
    if (!product) {
        throw new AppError(
            "Product not found",
            404,
            "NOT_FOUND"
        );
    }

    if (categoryId) {
        if (!mongoose.Types.ObjectId.isValid(categoryId)) {
            throw new AppError(
                "Invalid category ID",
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
    }

    if (warehouseId) {
        if (!mongoose.Types.ObjectId.isValid(warehouseId)) {
            throw new AppError(
                "Invalid warehouse ID",
                400,
                "VALIDATION_ERROR"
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
    }

    if (supplierId) {
        if (!mongoose.Types.ObjectId.isValid(supplierId)) {
            throw new AppError(
                "Invalid supplier ID",
                400,
                "VALIDATION_ERROR"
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
    }

    if (sku && sku.toUpperCase() !== product.sku) {
        const existingSku = await Product.findOne({ tenantId, sku: sku.toUpperCase(), _id: { $ne: productId } });
        if (existingSku) {
            throw new AppError(
                "Product with this SKU already exists",
                409,
                "DUPLICATE_RESOURCE"
            );
        }
    }

    if (name !== undefined) product.name = name;
    if (description !== undefined) product.description = description;
    if (sku !== undefined) product.sku = sku.toUpperCase();
    if (categoryId !== undefined) product.categoryId = categoryId;
    if (warehouseId !== undefined) product.warehouseId = warehouseId;
    if (supplierId !== undefined) product.supplierId = supplierId;
    if (unitPrice !== undefined) product.unitPrice = unitPrice;
    if (costPrice !== undefined) product.costPrice = costPrice;
    if (quantity !== undefined) product.quantity = quantity;
    if (lowStockAlert !== undefined) product.lowStockAlert = lowStockAlert;
    if (unit !== undefined) product.unit = unit;
    if (images !== undefined) product.images = images;
    if (isActive !== undefined) product.isActive = isActive;

    await product.save();

    return product;
};

export default updateProductService;
