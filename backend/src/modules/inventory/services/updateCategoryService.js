import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { categorySchema } from "../models/categoryModel.js";

const updateCategoryService = async ({
    tenantId, tenantConnection, categoryId, name, description, isActive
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

    if (name && name !== category.name) {
        const existingCategory = await Category.findOne({ tenantId, name, _id: { $ne: categoryId } });

        if (existingCategory) {
            throw new AppError(
                "Category with this name already exists",
                409,
                "DUPLICATE_RESOURCE"
            );
        }
    }

    if (name !== undefined) {
        category.name = name;
    }

    if (description !== undefined) {
        category.description = description;
    }

    if (isActive !== undefined) {
        category.isActive = isActive;
    }

    await category.save();

    return category;
};

export default updateCategoryService;