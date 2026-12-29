import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import deleteEmployeeService from "../services/deleteEmployeeService.js";

const deleteEmployeeController = asyncHandler(async (req, res) => {
    const result = await deleteEmployeeService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        employeeId: req.params.id,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Employee deleted successfully",
        data: result,
    });
}
);

export default deleteEmployeeController;