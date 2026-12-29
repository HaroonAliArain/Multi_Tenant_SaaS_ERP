import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import createSupplierService from "../services/createSupplierService.js";

const createSupplierController = asyncHandler(async (req, res) => {
    const supplier = await createSupplierService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,

        name: req.body.name,
        email: req.body.email,
        phone: req.body.phone,
        company: req.body.company,
        address: req.body.address,
        contactPerson: req.body.contactPerson,
        isActive: req.body.isActive,
    });

    return sendSuccess(res, {
        statusCode: 201,
        message: "Supplier created successfully",
        data: supplier,
    });
});

export default createSupplierController;