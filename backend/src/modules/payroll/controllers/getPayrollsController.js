import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getPayrollsService from "../services/getPayrollsService.js";

const getPayrollsController = asyncHandler(async (req, res) => {
    const payrolls = await getPayrollsService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        month: req.query.month,
        year: req.query.year,
        employeeId: req.query.employeeId,
        status: req.query.status,
        userId: req.user.userId,
        userRole: req.user.role,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Payrolls retrieved successfully",
        data: payrolls,
    });
}
);

export default getPayrollsController;