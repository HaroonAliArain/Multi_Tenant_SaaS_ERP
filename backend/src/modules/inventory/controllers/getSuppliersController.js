import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getSuppliersService from "../services/getSuppliersService.js";

const getSuppliersController = asyncHandler(async (req, res) => {
    const suppliers = await getSuppliersService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Suppliers retrieved successfully",
        data: suppliers,
    });
});

export default getSuppliersController;