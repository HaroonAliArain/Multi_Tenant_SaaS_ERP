import asyncHandler from "../../../core/utils/asyncHandler.js";

import getEmployeeReportService from "../services/getEmployeeReportService.js";

const getEmployeeReportController = asyncHandler(async (req, res) => {
    const report = await getEmployeeReportService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        departmentId: req.query.departmentId,
        designationId: req.query.designationId,
        employmentType: req.query.employmentType,
        salaryType: req.query.salaryType,
        status: req.query.status,
    });

    res.status(200).json({
        success: true,
        message: "Employee report fetched successfully",
        data: report,
    });
});

export default getEmployeeReportController;