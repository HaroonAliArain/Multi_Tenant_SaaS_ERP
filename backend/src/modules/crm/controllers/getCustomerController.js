import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getCustomerService from "../services/getCustomerService.js";

const getCustomerController = asyncHandler(async (req, res) => {
    const customer = await getCustomerService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        customerId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Customer fetched successfully",
        data: customer,
    });
});

export default getCustomerController;