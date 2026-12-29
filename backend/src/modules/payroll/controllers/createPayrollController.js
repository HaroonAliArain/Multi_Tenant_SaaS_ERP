import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import createPayrollService from "../services/createPayrollService.js";

const createPayrollController = asyncHandler(async (req, res) => {
    const payroll = await createPayrollService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,

        employeeId: req.body.employeeId,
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
        statusCode: 201,
        message: "Payroll created successfully",
        data: payroll,
    });
}
);

export default createPayrollController;