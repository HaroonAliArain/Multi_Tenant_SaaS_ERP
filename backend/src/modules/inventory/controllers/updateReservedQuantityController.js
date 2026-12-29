import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateReservedQuantityService from "../services/updateReservedQuantityService.js";

const updateReservedQuantityController = asyncHandler(async (req, res) => {
    const stock = await updateReservedQuantityService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        stockId: req.params.id,
        reservedQuantity: req.body.reservedQuantity,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Reserved quantity updated successfully",
        data: stock,
    });
});

export default updateReservedQuantityController;
