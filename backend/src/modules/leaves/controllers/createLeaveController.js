import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import createLeaveService from "../services/createLeaveService.js";

const createLeaveController = asyncHandler(async (req, res) => {
    const leave = await createLeaveService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        userId: req.user.role === "employee" ? req.user.userId : undefined,
        employeeId: req.body.employeeId,
        leaveType: req.body.leaveType,
        startDate: req.body.startDate,
        endDate: req.body.endDate,
        reason: req.body.reason,
    });

    return sendSuccess(res, {
        statusCode: 201,
        message: "Leave created successfully",
        data: leave,
    });
}
);

export default createLeaveController;