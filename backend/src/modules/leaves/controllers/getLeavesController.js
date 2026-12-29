import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";
import getLeavesService from "../services/getLeavesService.js";

const getLeavesController = asyncHandler(async (req, res) => {
    const leaves = await getLeavesService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        status: req.query.status,
        leaveType: req.query.leaveType,
        employeeId: req.user.role === "employee" ? undefined : req.query.employeeId,
        userId: req.user.role === "employee" ? req.user.userId : undefined,
        page: req.query.page,
        limit: req.query.limit,
        startDate: req.query.startDate,
        endDate: req.query.endDate,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Leaves fetched successfully",
        data: leaves,
    });
});

export default getLeavesController;
