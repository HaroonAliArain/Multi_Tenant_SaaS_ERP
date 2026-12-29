import getTenantModel from "../../../core/utils/getTenantModel.js";

import { categorySchema } from "../models/categoryModel.js";

const getCategoriesService = async ({
    tenantId, tenantConnection,
}) => {
    const Category = getTenantModel(tenantConnection, "Category", categorySchema);

    const categories = await Category.find({ tenantId })
        .sort({ createdAt: -1 });

    return categories;
};

export default getCategoriesService;