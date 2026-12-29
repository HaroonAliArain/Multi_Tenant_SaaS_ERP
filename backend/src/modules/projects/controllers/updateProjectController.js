import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateProjectService from "../services/updateProjectService.js";

const updateProjectController = asyncHandler(async (req, res) => {
    const project = await updateProjectService({
        tenantId: req.user.tenantId,
        tenantConnection:
            req.tenantConnection,
        projectId: req.params.id,
        updates: req.body,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Project updated successfully",
        data: project,
    });
}
);

export default updateProjectController;