import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";
import updateMyEmployeeService from "../services/updateMyEmployeeService.js";

const updateMyEmployeeController = asyncHandler(async (req, res) => {
    const employee = await updateMyEmployeeService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        userId: req.user.userId,
        data: req.body,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Employee profile updated successfully",
        data: employee,
    });
});

export default updateMyEmployeeController;
