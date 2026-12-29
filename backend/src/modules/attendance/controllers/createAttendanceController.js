import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import createAttendanceService from "../services/createAttendanceService.js";

const createAttendanceController = asyncHandler(async (req, res) => {
    const attendance = await createAttendanceService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        employeeId: req.body.employeeId,
        date: req.body.date,
        checkIn: req.body.checkIn,
        checkOut: req.body.checkOut,
        status: req.body.status,
        notes: req.body.notes,
    });

    return sendSuccess(res, {
        statusCode: 201,
        message: "Attendance created successfully",
        data: attendance,
    });
}
);

export default createAttendanceController;