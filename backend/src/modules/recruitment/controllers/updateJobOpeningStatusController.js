import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateJobOpeningStatusService from "../services/updateJobOpeningStatusService.js";

const updateJobOpeningStatusController = asyncHandler(async (req, res) => {
    const jobOpening = await updateJobOpeningStatusService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        jobOpeningId: req.params.id,
        status: req.body.status,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Job opening status updated successfully",
        data: jobOpening,
    });
});

export default updateJobOpeningStatusController;