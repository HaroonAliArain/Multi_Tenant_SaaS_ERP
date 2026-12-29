import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getProductService from "../services/getProductService.js";

const getProductController = asyncHandler(async (req, res) => {
    const product = await getProductService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        productId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Product retrieved successfully",
        data: product,
    });
});

export default getProductController;
