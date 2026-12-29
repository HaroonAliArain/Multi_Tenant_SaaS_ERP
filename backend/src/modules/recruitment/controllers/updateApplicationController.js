import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateApplicationService from "../services/updateApplicationService.js";

const updateApplicationController = asyncHandler(async (req, res) => {
    const application = await updateApplicationService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        applicationId: req.params.id,
        candidateId: req.body.candidateId,
        jobOpeningId: req.body.jobOpeningId,
        coverLetter: req.body.coverLetter,
        appliedAt: req.body.appliedAt,
        rejectionReason: req.body.rejectionReason,
        notes: req.body.notes,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Application updated successfully",
        data: application,
    });
});

export default updateApplicationController;