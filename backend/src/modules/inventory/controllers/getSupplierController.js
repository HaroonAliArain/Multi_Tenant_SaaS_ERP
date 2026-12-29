import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getSupplierService from "../services/getSupplierService.js";

const getSupplierController = asyncHandler(async (req, res) => {
    const supplier = await getSupplierService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        supplierId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Supplier retrieved successfully",
        data: supplier,
    });
});

export default getSupplierController;