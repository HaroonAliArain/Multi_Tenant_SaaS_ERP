import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import deleteApplicationService from "../services/deleteApplicationService.js";

const deleteApplicationController = asyncHandler(async (req, res) => {
    const application = await deleteApplicationService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        applicationId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Application deleted successfully",
        data: application,
    });
});

export default deleteApplicationController;