import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import deleteCustomerService from "../services/deleteCustomerService.js";

const deleteCustomerController = asyncHandler(async (req, res) => {
    await deleteCustomerService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        customerId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Customer deleted successfully",
        data: null,
    });
});

export default deleteCustomerController;