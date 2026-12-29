import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { categorySchema } from "../models/categoryModel.js";

const createCategoryService = async ({
    tenantId, tenantConnection, name, description, isActive
}) => {
    const Category = getTenantModel(tenantConnection, "Category", categorySchema);

    const existingCategory = await Category.findOne({ tenantId, name });

    if (existingCategory) {
        throw new AppError(
            "Category with this name already exists",
            409,
            "DUPLICATE_RESOURCE"
        );
    }

    const category = await Category.create({
        tenantId,
        name,
        description,
        isActive,
    });

    return category;
};

export default createCategoryService;