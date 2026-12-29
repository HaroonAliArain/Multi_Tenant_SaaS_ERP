import asyncHandler from "../../../core/utils/asyncHandler.js";
import { sendSuccess } from "../../../core/utils/response.js";
import getEmployeesService from "../services/getEmployeesService.js";

const getEmployeesController = asyncHandler(async (req, res) => {
    const result = await getEmployeesService({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        page: req.query.page,
        limit: req.query.limit,
        search: req.query.search,
        departmentId: req.query.departmentId,
        designationId: req.query.designationId,
        status: req.query.status,
        employmentType: req.query.employmentType,
    });

    return sendSuccess(res, {
        statusCode: 200,
        message: "Employees fetched successfully",
        data: result,
    });
});

export default getEmployeesController;
