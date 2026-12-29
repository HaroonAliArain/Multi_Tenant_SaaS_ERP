import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateSupplierStatusService from "../services/updateSupplierStatusService.js";

const updateSupplierStatusController = asyncHandler(async (req, res) => {
    const supplier = await updateSupplierStatusService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        supplierId: req.params.id,
        isActive: req.body.isActive,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Supplier status updated successfully",
        data: supplier,
    });
});

export default updateSupplierStatusController;