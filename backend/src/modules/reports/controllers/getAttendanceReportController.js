import asyncHandler from "../../../core/utils/asyncHandler.js";

import getAttendanceReportService from "../services/getAttendanceReportService.js";

const getAttendanceReportController = asyncHandler(async (req, res) => {
    const report = await getAttendanceReportService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        startDate: req.query.startDate,
        endDate: req.query.endDate,
        employeeId: req.query.employeeId,
        status: req.query.status,
    });

    res.status(200).json({
        success: true,
        message: "Attendance report fetched successfully",
        data: report,
    });
});

export default getAttendanceReportController;