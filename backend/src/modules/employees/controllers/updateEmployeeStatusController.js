import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateEmployeeStatusService from "../services/updateEmployeeStatusService.js";

const updateEmployeeStatusController = asyncHandler(async (req, res) => {
    const employee = await updateEmployeeStatusService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        employeeId: req.params.id,
        status: req.body.status,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Employee status updated successfully",
        data: employee,
    });
}
);

export default updateEmployeeStatusController;