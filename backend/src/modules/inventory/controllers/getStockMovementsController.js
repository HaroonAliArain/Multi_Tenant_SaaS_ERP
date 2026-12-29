import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getStockMovementsService from "../services/getStockMovementsService.js";

const getStockMovementsController = asyncHandler(async (req, res) => {
    const stockMovements = await getStockMovementsService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Stock movements retrieved successfully",
        data: stockMovements,
    });
});

export default getStockMovementsController;
