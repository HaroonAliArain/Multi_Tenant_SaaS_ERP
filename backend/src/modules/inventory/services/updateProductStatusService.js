import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { productSchema } from "../models/productModel.js";

const updateProductStatusService = async ({
    tenantId, tenantConnection, productId, isActive
}) => {
    if (!mongoose.Types.ObjectId.isValid(productId)) {
        throw new AppError(
            "Invalid product ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Product = getTenantModel(tenantConnection, "Product", productSchema);

    const product = await Product.findOne({ _id: productId, tenantId });

    if (!product) {
        throw new AppError(
            "Product not found",
            404,
            "NOT_FOUND"
        );
    }

    product.isActive = isActive;
    await product.save();

    return product;
};

export default updateProductStatusService;
