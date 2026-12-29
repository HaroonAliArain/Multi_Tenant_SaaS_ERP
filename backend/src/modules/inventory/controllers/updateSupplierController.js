import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateSupplierService from "../services/updateSupplierService.js";

const updateSupplierController = asyncHandler(async (req, res) => {
    const supplier = await updateSupplierService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        supplierId: req.params.id,

        name: req.body.name,
        email: req.body.email,
        phone: req.body.phone,
        company: req.body.company,
        address: req.body.address,
        contactPerson: req.body.contactPerson,
        isActive: req.body.isActive,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Supplier updated successfully",
        data: supplier,
    });
});

export default updateSupplierController;