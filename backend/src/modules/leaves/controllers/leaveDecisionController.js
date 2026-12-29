import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";
import updateLeaveStatusService from "../services/updateLeaveStatusService.js";

const createLeaveDecisionController = (status) => asyncHandler(async (req, res) => {
    const leave = await updateLeaveStatusService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        leaveId: req.params.id,
        status,
        approvalNote: req.body?.approvalNote,
        userId: req.user.userId,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: `Leave ${status} successfully`,
        data: leave,
    });
});

export const approveLeaveController = createLeaveDecisionController("approved");
export const rejectLeaveController = createLeaveDecisionController("rejected");
