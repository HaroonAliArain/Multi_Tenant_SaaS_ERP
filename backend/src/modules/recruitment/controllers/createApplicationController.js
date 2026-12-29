import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import createApplicationService from "../services/createApplicationService.js";

const createApplicationController = asyncHandler(async (req, res) => {
    const application = await createApplicationService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        candidateId: req.body.candidateId,
        jobOpeningId: req.body.jobOpeningId,
        coverLetter: req.body.coverLetter,
        appliedAt: req.body.appliedAt,
        status: req.body.status,
        rejectionReason: req.body.rejectionReason,
        notes: req.body.notes,
    });

    return sendSuccess(res, {
        statusCode: 201,
        message: "Application created successfully",
        data: application,
    });
});

export default createApplicationController;