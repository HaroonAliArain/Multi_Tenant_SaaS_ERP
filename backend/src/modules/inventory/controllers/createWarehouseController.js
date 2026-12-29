import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import createWarehouseService from "../services/createWarehouseService.js";

const createWarehouseController = asyncHandler(async (req, res) => {
    const warehouse = await createWarehouseService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,

        name: req.body.name,
        code: req.body.code,
        address: req.body.address,
        managerId: req.body.managerId,
        isActive: req.body.isActive,
    });

    return sendSuccess(res, {
        statusCode: 201,
        message: "Warehouse created successfully",
        data: warehouse,
    });
});

export default createWarehouseController;