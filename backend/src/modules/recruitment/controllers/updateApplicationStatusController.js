import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateApplicationStatusService from "../services/updateApplicationStatusService.js";

const updateApplicationStatusController = asyncHandler(async (req, res) => {
    const application = await updateApplicationStatusService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        applicationId: req.params.id,
        status: req.body.status,
        rejectionReason: req.body.rejectionReason,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Application status updated successfully",
        data: application,
    });
});

export default updateApplicationStatusController;