import asyncHandler from "../../../core/utils/asyncHandler.js";

import getPayrollReportService from "../services/getPayrollReportService.js";

const getPayrollReportController = asyncHandler(async (req, res) => {
    const report = await getPayrollReportService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        employeeId: req.query.employeeId,
        month: req.query.month,
        year: req.query.year,
        status: req.query.status,
    });

    res.status(200).json({
        success: true,
        message: "Payroll report fetched successfully",
        data: report,
    });
});

export default getPayrollReportController;