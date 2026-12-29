import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getPayrollService from "../services/getPayrollService.js";

const getPayrollController = asyncHandler(async (req, res) => {
    const payroll = await getPayrollService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        payrollId: req.params.id,
        userId: req.user.userId,
        userRole: req.user.role,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Payroll retrieved successfully",
        data: payroll,
    });
}
);

export default getPayrollController;