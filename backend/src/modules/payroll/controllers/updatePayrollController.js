import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updatePayrollService from "../services/updatePayrollService.js";

const updatePayrollController = asyncHandler(async (req, res) => {
    const payroll = await updatePayrollService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        payrollId: req.params.id,

        month: req.body.month,
        year: req.body.year,
        basicSalary: req.body.basicSalary,
        allowances: req.body.allowances,
        deductions: req.body.deductions,
        overtimePay: req.body.overtimePay,
        totalDaysWorked: req.body.totalDaysWorked,
        totalLeaves: req.body.totalLeaves,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Payroll updated successfully",
        data: payroll,
    });
}
);

export default updatePayrollController;