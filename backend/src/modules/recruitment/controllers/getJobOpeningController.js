import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getJobOpeningService from "../services/getJobOpeningService.js";

const getJobOpeningController = asyncHandler(async (req, res) => {
    const jobOpening = await getJobOpeningService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        jobOpeningId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Job opening fetched successfully",
        data: jobOpening,
    });
});

export default getJobOpeningController;