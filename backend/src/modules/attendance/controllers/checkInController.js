import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";
import checkInService from "../services/checkInService.js";

const checkInController = asyncHandler(async (req, res) => {
    const attendance = await checkInService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        userId: req.user.userId,
    });

    return sendSuccess(res, {
        statusCode: 201,
        message: "Checked in successfully",
        data: attendance,
    });
});

export default checkInController;
