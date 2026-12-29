import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";
import getMyEmployeeService from "../services/getMyEmployeeService.js";

const getMyEmployeeController = asyncHandler(async (req, res) => {
    const employee = await getMyEmployeeService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        userId: req.user.userId,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Employee profile fetched successfully",
        data: employee,
    });
});

export default getMyEmployeeController;
