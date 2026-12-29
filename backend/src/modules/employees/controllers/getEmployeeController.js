import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getEmployeeService from "../services/getEmployeeService.js";

const getEmployeeController = asyncHandler(async (req, res) => {
    const employee = await getEmployeeService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        employeeId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Employee fetched successfully",
        data: employee,
    });
}
);

export default getEmployeeController;