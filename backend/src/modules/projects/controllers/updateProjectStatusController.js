import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateProjectStatusService from "../services/updateProjectStatusService.js";

const updateProjectStatusController = asyncHandler(async (req, res) => {
    const project = await updateProjectStatusService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        projectId: req.params.id,
        status: req.body.status,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Project status updated successfully",
        data: project,
    });
}
);

export default updateProjectStatusController;