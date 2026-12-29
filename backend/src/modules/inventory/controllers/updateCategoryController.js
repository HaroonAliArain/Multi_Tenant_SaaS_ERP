import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateCategoryService from "../services/updateCategoryService.js";

const updateCategoryController = asyncHandler(async (req, res) => {
    const category = await updateCategoryService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        categoryId: req.params.id,

        name: req.body.name,
        description: req.body.description,
        isActive: req.body.isActive,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Category updated successfully",
        data: category,
    });
});

export default updateCategoryController;