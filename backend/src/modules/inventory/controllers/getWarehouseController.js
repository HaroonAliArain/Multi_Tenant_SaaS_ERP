import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getWarehouseService from "../services/getWarehouseService.js";

const getWarehouseController = asyncHandler(async (req, res) => {
    const warehouse = await getWarehouseService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        warehouseId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Warehouse retrieved successfully",
        data: warehouse,
    });
});

export default getWarehouseController;