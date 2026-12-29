import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";

import getAttendancesService from "../services/getAttendancesService.js";
import getMyAttendanceService from "../services/getMyAttendanceService.js";

const getAttendancesController = asyncHandler(async (req, res) => {
    const service = req.user.role === "employee" ? getMyAttendanceService : getAttendancesService;
    const filters = {
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        status: req.query.status,
        date: req.query.date,
        page: req.query.page,
        limit: req.query.limit,
    };
    const result = await service(req.user.role === "employee"
        ? { ...filters, userId: req.user.userId }
        : { ...filters, employeeId: req.query.employeeId });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Attendance records fetched successfully",
        data: result,
    });
}
);

export default getAttendancesController;