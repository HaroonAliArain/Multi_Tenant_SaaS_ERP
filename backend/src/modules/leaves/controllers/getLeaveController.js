import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getLeaveService from "../services/getLeaveService.js";

const getLeaveController = asyncHandler(async (req, res) => {
    const leave = await getLeaveService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        leaveId: req.params.id,
        userId: req.user.role === "employee" ? req.user.userId : undefined,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Leave fetched successfully",
        data: leave,
    });
}
);

export default getLeaveController;