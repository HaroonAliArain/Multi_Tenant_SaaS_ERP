import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { categorySchema } from "../models/categoryModel.js";
import { productSchema } from "../models/productModel.js";

const deleteCategoryService = async ({
    tenantId, tenantConnection, categoryId
}) => {
    if (!mongoose.Types.ObjectId.isValid(categoryId)) {
        throw new AppError(
            "Invalid category ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Category = getTenantModel(tenantConnection, "Category", categorySchema);
    const Product = getTenantModel(tenantConnection, "Product", productSchema);

    const category = await Category.findOne({ _id: categoryId, tenantId });

    if (!category) {
        throw new AppError(
            "Category not found",
            404,
            "NOT_FOUND"
        );
    }

    const productUsingCategory = await Product.findOne({ tenantId, categoryId });

    if (productUsingCategory) {
        throw new AppError(
            "Category cannot be deleted because it is being used by a product",
            409,
            "RESOURCE_IN_USE"
        );
    }

    await Category.deleteOne({ _id: categoryId, tenantId });

    return category;
};

export default deleteCategoryService;