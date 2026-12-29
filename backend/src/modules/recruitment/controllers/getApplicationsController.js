import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getApplicationsService from "../services/getApplicationsService.js";

const getApplicationsController = asyncHandler(async (req, res) => {
    const applications = await getApplicationsService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Applications fetched successfully",
        data: applications,
    });
});

export default getApplicationsController;