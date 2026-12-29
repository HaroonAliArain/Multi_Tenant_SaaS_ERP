import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getCategoryService from "../services/getCategoryService.js";

const getCategoryController = asyncHandler(async (req, res) => {
    const category = await getCategoryService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        categoryId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Category fetched successfully",
        data: category,
    });
});

export default getCategoryController;