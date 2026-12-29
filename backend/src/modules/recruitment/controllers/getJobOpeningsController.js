import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getJobOpeningsService from "../services/getJobOpeningsService.js";

const getJobOpeningsController = asyncHandler(async (req, res) => {
    const jobOpenings = await getJobOpeningsService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Job openings fetched successfully",
        data: jobOpenings,
    });
});

export default getJobOpeningsController;