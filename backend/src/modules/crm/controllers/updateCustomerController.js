import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateCustomerService from "../services/updateCustomerService.js";

const updateCustomerController = asyncHandler(async (req, res) => {
    const customer = await updateCustomerService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,

        customerId: req.params.id,
        name: req.body.name,
        email: req.body.email,
        phone: req.body.phone,
        company: req.body.company,
        address: req.body.address,
        type: req.body.type,
        assignedTo: req.body.assignedTo,
        tags: req.body.tags,
        notes: req.body.notes,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Customer updated successfully",
        data: customer,
    });
});

export default updateCustomerController;