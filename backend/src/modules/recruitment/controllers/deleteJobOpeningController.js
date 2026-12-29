import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import deleteJobOpeningService from "../services/deleteJobOpeningService.js";

const deleteJobOpeningController = asyncHandler(async (req, res) => {
    const jobOpening = await deleteJobOpeningService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        jobOpeningId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Job opening deleted successfully",
        data: jobOpening,
    });
});

export default deleteJobOpeningController;