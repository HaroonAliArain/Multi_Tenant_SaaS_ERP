import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";
import getProjectMilestonesService from "../services/getProjectMilestonesService.js";

const getProjectMilestonesController = asyncHandler(async (req, res) => {
    const milestones = await getProjectMilestonesService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        projectId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Project milestones fetched successfully",
        data: milestones,
    });
});

export default getProjectMilestonesController;
