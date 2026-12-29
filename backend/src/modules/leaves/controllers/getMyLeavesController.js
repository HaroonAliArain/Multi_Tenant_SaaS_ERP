import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";
import getLeavesService from "../services/getLeavesService.js";

const getMyLeavesController = asyncHandler(async (req, res) => {
    const leaves = await getLeavesService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        status: req.query.status,
        leaveType: req.query.leaveType,
        userId: req.user.userId,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Leaves fetched successfully",
        data: leaves,
    });
});

export default getMyLeavesController;
