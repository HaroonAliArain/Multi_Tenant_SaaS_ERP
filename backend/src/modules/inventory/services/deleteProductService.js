import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { productSchema } from "../models/productModel.js";

const deleteProductService = async ({
    tenantId, tenantConnection, productId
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

    await Product.deleteOne({ _id: productId, tenantId });

    return product;
};

export default deleteProductService;
