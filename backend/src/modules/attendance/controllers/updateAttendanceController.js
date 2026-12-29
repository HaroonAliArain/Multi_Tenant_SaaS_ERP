import asyncHandler from "../../../core/utils/asyncHandler.js";

import { sendSuccess } from "../../../core/utils/response.js";

import updateAttendanceService from "../services/updateAttendanceService.js";

const updateAttendanceController = asyncHandler(async (req, res) => {
    const attendance = await updateAttendanceService({
        attendanceId: req.params.id,
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        data: req.body,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Attendance updated successfully",
        data: attendance,
    });
}
);

export default updateAttendanceController;