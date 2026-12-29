import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import updateAttendanceStatusService from "../services/updateAttendanceStatusService.js";

const updateAttendanceStatusController = asyncHandler(async (req, res) => {
    const attendance = await updateAttendanceStatusService({
        attendanceId: req.params.id,
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        status: req.body.status,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Attendance status updated successfully",
        data: attendance,
    });
}
);

export default updateAttendanceStatusController;