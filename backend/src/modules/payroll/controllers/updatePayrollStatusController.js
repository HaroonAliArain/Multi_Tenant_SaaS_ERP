import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updatePayrollStatusService from "../services/updatePayrollStatusService.js";

const updatePayrollStatusController = asyncHandler(async (req, res) => {
    const payroll =
        await updatePayrollStatusService({
            tenantId: req.user.tenantId,
            tenantConnection: req.tenantConnection,
            payrollId: req.params.id,
            status: req.body.status,
        });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Payroll status updated successfully",
        data: payroll,
    });
}
);

export default updatePayrollStatusController;