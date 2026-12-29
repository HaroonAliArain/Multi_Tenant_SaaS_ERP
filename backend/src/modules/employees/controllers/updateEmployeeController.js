import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateEmployeeService from "../services/updateEmployeeService.js";

const updateEmployeeController = asyncHandler(async (req, res) => {
    const employee = await updateEmployeeService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        employeeId: req.params.id,
        data: req.body,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Employee updated successfully",
        data: employee,
    });
}
);

export default updateEmployeeController;