import asyncHandler from "../../../core/utils/asyncHandler.js";

import getLeaveReportService from "../services/getLeaveReportService.js";

const getLeaveReportController = asyncHandler(async (req, res) => {
    const report = await getLeaveReportService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        startDate: req.query.startDate,
        endDate: req.query.endDate,
        employeeId: req.query.employeeId,
        leaveType: req.query.leaveType,
        status: req.query.status,
    });

    res.status(200).json({
        success: true,
        message: "Leave report fetched successfully",
        data: report,
    });
});

export default getLeaveReportController;