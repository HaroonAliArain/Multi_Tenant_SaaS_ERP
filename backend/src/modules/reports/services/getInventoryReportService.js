import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { productSchema } from "../../inventory/models/productModel.js";
import { stockSchema } from "../../inventory/models/stockModel.js";

import AppError from "../../../core/errors/appError.js";

const getInventoryReportService = async ({
    tenantId, tenantConnection, warehouseId, categoryId, supplierId, isActive
}) => {
    const Product = getTenantModel(tenantConnection, "Product", productSchema);
    const Stock = getTenantModel(tenantConnection, "Stock", stockSchema);

    const productFilter = { tenantId };

    if (warehouseId !== undefined) {
        if (!mongoose.Types.ObjectId.isValid(warehouseId)) {
            throw new AppError(
                "Invalid warehouse ID",
                400,
                "VALIDATION_ERROR"
            );
        }

        productFilter.warehouseId = warehouseId;
    }

    if (categoryId !== undefined) {
        if (!mongoose.Types.ObjectId.isValid(categoryId)) {
            throw new AppError(
                "Invalid category ID",
                400,
                "VALIDATION_ERROR"
            );
        }

        productFilter.categoryId = categoryId;
    }

    if (supplierId !== undefined) {
        if (!mongoose.Types.ObjectId.isValid(supplierId)) {
            throw new AppError(
                "Invalid supplier ID",
                400,
                "VALIDATION_ERROR"
            );
        }

        productFilter.supplierId = supplierId;
    }

    if (isActive !== undefined) {
        if (isActive !== "true" && isActive !== "false") {
            throw new AppError(
                "isActive must be true or false",
                400,
                "VALIDATION_ERROR"
            );
        }

        productFilter.isActive = isActive === "true";
    }

    const products = await Product.find(productFilter)
        .sort({ createdAt: 1 })
        .lean();

    const productIds = products.map((product) => product._id);

    const stockFilter = { tenantId };

    if (productIds.length > 0) {
        stockFilter.productId = { $in: productIds };
    } else {
        stockFilter.productId = { $in: [] };
    }

    const stockRecords = await Stock.find(stockFilter)
        .sort({ createdAt: 1 })
        .lean();

    const stockByProduct = {};

    stockRecords.forEach((stock) => {
        const productId = stock.productId.toString();

        if (!stockByProduct[productId]) {
            stockByProduct[productId] = {
                quantity: 0,
                reservedQuantity: 0,
                availableQuantity: 0,
            };
        }

        stockByProduct[productId].quantity += stock.quantity || 0;
        stockByProduct[productId].reservedQuantity += stock.reservedQuantity || 0;
        stockByProduct[productId].availableQuantity += (stock.quantity || 0) - (stock.reservedQuantity || 0);
    });

    const summary = {
        totalProducts: products.length,
        activeProducts: 0,
        inactiveProducts: 0,
        totalStockQuantity: 0,
        totalReservedQuantity: 0,
        totalAvailableQuantity: 0,
        totalInventoryValue: 0,
        lowStockProducts: 0,
    };

    const records = products.map((product) => {
        const stock = stockByProduct[product._id.toString()] || {
            quantity: 0,
            reservedQuantity: 0,
            availableQuantity: 0,
        };

        if (product.isActive) {
            summary.activeProducts += 1;
        } else {
            summary.inactiveProducts += 1;
        }

        summary.totalStockQuantity += stock.quantity;
        summary.totalReservedQuantity += stock.reservedQuantity;
        summary.totalAvailableQuantity += stock.availableQuantity;
        summary.totalInventoryValue += stock.quantity * (product.costPrice || 0);

        if (stock.availableQuantity <= product.lowStockAlert) {
            summary.lowStockProducts += 1;
        }

        return {
            productId: product._id,
            name: product.name,
            sku: product.sku,
            categoryId: product.categoryId,
            warehouseId: product.warehouseId,
            supplierId: product.supplierId,
            unitPrice: product.unitPrice,
            costPrice: product.costPrice,
            lowStockAlert: product.lowStockAlert,
            unit: product.unit,
            isActive: product.isActive,
            stockQuantity: stock.quantity,
            reservedQuantity: stock.reservedQuantity,
            availableQuantity: stock.availableQuantity,
            inventoryValue: stock.quantity * (product.costPrice || 0),
        };
    });

    return {
        filters: {
            warehouseId: warehouseId || null,
            categoryId: categoryId || null,
            supplierId: supplierId || null,
            isActive: isActive !== undefined ? isActive === "true" : null,
        },
        summary,
        records,
    };
};

export default getInventoryReportService;