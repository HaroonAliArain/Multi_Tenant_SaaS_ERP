import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";
import getProjectTeamService from "../services/getProjectTeamService.js";

const getProjectTeamController = asyncHandler(async (req, res) => {
    const team = await getProjectTeamService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        projectId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Project team fetched successfully",
        data: team,
    });
});

export default getProjectTeamController;
