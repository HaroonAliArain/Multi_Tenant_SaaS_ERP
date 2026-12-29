import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import deleteWarehouseService from "../services/deleteWarehouseService.js";

const deleteWarehouseController = asyncHandler(async (req, res) => {
    const warehouse = await deleteWarehouseService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        warehouseId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Warehouse deleted successfully",
        data: warehouse,
    });
});

export default deleteWarehouseController;