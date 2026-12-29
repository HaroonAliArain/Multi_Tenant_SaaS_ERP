import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";
import checkOutService from "../services/checkOutService.js";

const checkOutController = asyncHandler(async (req, res) => {
    const attendance = await checkOutService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        userId: req.user.userId,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Checked out successfully",
        data: attendance,
    });
});

export default checkOutController;
