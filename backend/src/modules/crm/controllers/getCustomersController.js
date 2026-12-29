import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getCustomersService from "../services/getCustomersService.js";

const getCustomersController = asyncHandler(async (req, res) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;

    const result = await getCustomersService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        page,
        limit,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Customers fetched successfully",
        data: result,
    });
});

export default getCustomersController;