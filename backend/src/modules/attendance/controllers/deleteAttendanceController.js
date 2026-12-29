import asyncHandler from "../../../core/utils/asyncHandler.js";

import { sendSuccess } from "../../../core/utils/response.js";

import deleteAttendanceService from "../services/deleteAttendanceService.js";

const deleteAttendanceController = asyncHandler(async (req, res) => {
    const attendance = await deleteAttendanceService({
        attendanceId: req.params.id,
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Attendance deleted successfully",
        data: attendance,
    });
}
);

export default deleteAttendanceController;