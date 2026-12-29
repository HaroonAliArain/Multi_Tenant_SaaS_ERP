import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateWarehouseStatusService from "../services/updateWarehouseStatusService.js";

const updateWarehouseStatusController = asyncHandler(async (req, res) => {
    const warehouse = await updateWarehouseStatusService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        warehouseId: req.params.id,
        isActive: req.body.isActive,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Warehouse status updated successfully",
        data: warehouse,
    });
});

export default updateWarehouseStatusController;