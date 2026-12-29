import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";
import addProjectTeamMemberService from "../services/addProjectTeamMemberService.js";

const addProjectTeamMemberController = asyncHandler(async (req, res) => {
    const project = await addProjectTeamMemberService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        projectId: req.params.id,
        employeeId: req.body.employeeId,
    });

    return sendSuccess(res, {
        statusCode: 201,
        message: "Project team member added successfully",
        data: project,
    });
});

export default addProjectTeamMemberController;
