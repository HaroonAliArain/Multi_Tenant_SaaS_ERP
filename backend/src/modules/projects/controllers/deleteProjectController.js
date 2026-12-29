import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import deleteProjectService from "../services/deleteProjectService.js";

const deleteProjectController = asyncHandler(async (req, res) => {
    const project = await deleteProjectService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        projectId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Project deleted successfully",
        data: project,
    });
}
);

export default deleteProjectController;