import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import createCategoryService from "../services/createCategoryService.js";

const createCategoryController = asyncHandler(async (req, res) => {
    const category = await createCategoryService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,

        name: req.body.name,
        description: req.body.description,
        isActive: req.body.isActive,
    });

    return sendSuccess(res, {
        statusCode: 201,
        message: "Category created successfully",
        data: category,
    });
});

export default createCategoryController;