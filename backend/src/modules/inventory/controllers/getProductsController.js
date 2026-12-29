import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getProductsService from "../services/getProductsService.js";

const getProductsController = asyncHandler(async (req, res) => {
    const products = await getProductsService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Products retrieved successfully",
        data: products,
    });
});

export default getProductsController;
