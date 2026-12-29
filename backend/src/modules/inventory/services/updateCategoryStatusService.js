import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { categorySchema } from "../models/categoryModel.js";

const updateCategoryStatusService = async ({
    tenantId, tenantConnection, categoryId, isActive
}) => {
    if (!mongoose.Types.ObjectId.isValid(categoryId)) {
        throw new AppError(
            "Invalid category ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Category = getTenantModel(tenantConnection, "Category", categorySchema);

    const category = await Category.findOne({ _id: categoryId, tenantId });

    if (!category) {
        throw new AppError(
            "Category not found",
            404,
            "NOT_FOUND"
        );
    }

    category.isActive = isActive;
    await category.save();

    return category;
};

export default updateCategoryStatusService;