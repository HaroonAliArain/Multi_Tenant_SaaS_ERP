import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";
import getMyAttendanceService from "../services/getMyAttendanceService.js";

const getMyAttendanceController = asyncHandler(async (req, res) => {
    const attendance = await getMyAttendanceService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        userId: req.user.userId,
        status: req.query.status,
        date: req.query.date,
        page: req.query.page,
        limit: req.query.limit,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Attendance records fetched successfully",
        data: attendance,
    });
});

export default getMyAttendanceController;
