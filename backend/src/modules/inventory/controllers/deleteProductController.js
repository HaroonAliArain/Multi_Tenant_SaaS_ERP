import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import deleteProductService from "../services/deleteProductService.js";

const deleteProductController = asyncHandler(async (req, res) => {
    const product = await deleteProductService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        productId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Product deleted successfully",
        data: product,
    });
});

export default deleteProductController;
