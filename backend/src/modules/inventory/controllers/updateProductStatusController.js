import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateProductStatusService from "../services/updateProductStatusService.js";

const updateProductStatusController = asyncHandler(async (req, res) => {
    const product = await updateProductStatusService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        productId: req.params.id,
        isActive: req.body.isActive,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Product status updated successfully",
        data: product,
    });
});

export default updateProductStatusController;
