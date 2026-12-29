import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getProjectsService from "../services/getProjectsService.js";

const getProjectsController = asyncHandler(async (req, res) => {
    const projects = await getProjectsService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Projects fetched successfully",
        data: projects,
    });
}
);

export default getProjectsController;