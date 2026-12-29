import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateCategoryStatusService from "../services/updateCategoryStatusService.js";

const updateCategoryStatusController = asyncHandler(async (req, res) => {
    const category = await updateCategoryStatusService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        categoryId: req.params.id,
        isActive: req.body.isActive,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Category status updated successfully",
        data: category,
    });
});

export default updateCategoryStatusController;