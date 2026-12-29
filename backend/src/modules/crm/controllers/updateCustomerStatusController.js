import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateCustomerStatusService from "../services/updateCustomerStatusService.js";

const updateCustomerStatusController = asyncHandler(async (req, res) => {
    const customer = await updateCustomerStatusService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        customerId: req.params.id,
        status: req.body.status,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Customer status updated successfully",
        data: customer,
    });
});

export default updateCustomerStatusController;