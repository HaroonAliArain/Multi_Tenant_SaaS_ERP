import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getCategoriesService from "../services/getCategoriesService.js";

const getCategoriesController = asyncHandler(async (req, res) => {
    const categories = await getCategoriesService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Categories fetched successfully",
        data: categories,
    });
});

export default getCategoriesController;