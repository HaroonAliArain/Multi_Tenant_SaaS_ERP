import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";
import cancelLeaveService from "../services/cancelLeaveService.js";

const cancelLeaveController = asyncHandler(async (req, res) => {
    const leave = await cancelLeaveService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        leaveId: req.params.id,
        userId: req.user.role === "employee" ? req.user.userId : undefined,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Leave cancelled successfully",
        data: leave,
    });
});

export default cancelLeaveController;
