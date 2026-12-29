import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import createCustomerService from "../services/createCustomerService.js";

const createCustomerController = asyncHandler(async (req, res) => {
    const customer = await createCustomerService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,

        name: req.body.name,
        email: req.body.email,
        phone: req.body.phone,
        company: req.body.company,
        address: req.body.address,
        type: req.body.type,
        status: req.body.status,
        assignedTo: req.body.assignedTo,
        tags: req.body.tags,
        notes: req.body.notes,
    });

    return sendSuccess(res, {
        statusCode: 201,
        message: "Customer created successfully",
        data: customer,
    });
});

export default createCustomerController;