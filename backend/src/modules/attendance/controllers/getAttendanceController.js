import asyncHandler from "../../../core/utils/asyncHandler.js";

import { sendSuccess } from "../../../core/utils/response.js";

import getAttendanceService from "../services/getAttendanceService.js";

const getAttendanceController = asyncHandler(async (req, res) => {
    const attendance = await getAttendanceService({
        attendanceId: req.params.id,
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        userId: req.user.role === "employee" ? req.user.userId : undefined,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Attendance record fetched successfully",
        data: attendance,
    });
}
);

export default getAttendanceController;