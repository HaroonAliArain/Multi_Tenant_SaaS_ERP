import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateLeaveService from "../services/updateLeaveService.js";

const updateLeaveController = asyncHandler(async (req, res) => {
    const leave = await updateLeaveService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        leaveId: req.params.id,
        employeeId: req.body.employeeId,
        leaveType: req.body.leaveType,
        startDate: req.body.startDate,
        endDate: req.body.endDate,
        reason: req.body.reason,
        userId: req.user.role === "employee" ? req.user.userId : undefined,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Leave updated successfully",
        data: leave,
    });
}
);

export default updateLeaveController;