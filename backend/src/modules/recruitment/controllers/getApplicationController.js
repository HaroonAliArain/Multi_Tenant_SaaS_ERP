import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getApplicationService from "../services/getApplicationService.js";

const getApplicationController = asyncHandler(async (req, res) => {
    const application = await getApplicationService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        applicationId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Application fetched successfully",
        data: application,
    });
});

export default getApplicationController;