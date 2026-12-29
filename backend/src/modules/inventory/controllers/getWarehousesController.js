import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getWarehousesService from "../services/getWarehousesService.js";

const getWarehousesController = asyncHandler(async (req, res) => {
    const warehouses = await getWarehousesService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Warehouses retrieved successfully",
        data: warehouses,
    });
});

export default getWarehousesController;