import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import deleteCategoryService from "../services/deleteCategoryService.js";

const deleteCategoryController = asyncHandler(async (req, res) => {
    await deleteCategoryService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        categoryId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Category deleted successfully",
    });
});

export default deleteCategoryController;