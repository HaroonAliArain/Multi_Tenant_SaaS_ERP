import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";
import getProjectTasksService from "../services/getProjectTasksService.js";

const getProjectTasksController = asyncHandler(async (req, res) => {
    const tasks = await getProjectTasksService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        projectId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Project tasks fetched successfully",
        data: tasks,
    });
});

export default getProjectTasksController;
