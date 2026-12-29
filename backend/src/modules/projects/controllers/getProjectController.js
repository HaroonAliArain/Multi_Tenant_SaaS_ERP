import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getProjectService from "../services/getProjectService.js";

const getProjectController = asyncHandler(async (req, res) => {
    const project = await getProjectService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        projectId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Project fetched successfully",
        data: project,
    });
}
);

export default getProjectController;