import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import deleteSupplierService from "../services/deleteSupplierService.js";

const deleteSupplierController = asyncHandler(async (req, res) => {
    const supplier = await deleteSupplierService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        supplierId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Supplier deleted successfully",
        data: supplier,
    });
});

export default deleteSupplierController;