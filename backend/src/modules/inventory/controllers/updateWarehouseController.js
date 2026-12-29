import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateWarehouseService from "../services/updateWarehouseService.js";

const updateWarehouseController = asyncHandler(async (req, res) => {
    const warehouse = await updateWarehouseService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        warehouseId: req.params.id,

        name: req.body.name,
        code: req.body.code,
        address: req.body.address,
        managerId: req.body.managerId,
        isActive: req.body.isActive,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Warehouse updated successfully",
        data: warehouse,
    });
});

export default updateWarehouseController;