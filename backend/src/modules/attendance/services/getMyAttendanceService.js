import getTenantModel from "../../../core/utils/getTenantModel.js";
import { employeeSchema } from "../../employees/models/employeeModel.js";
import AppError from "../../../core/errors/appError.js";
import getAttendancesService from "./getAttendancesService.js";

const getMyAttendanceService = async ({
    tenantId, tenantConnection, userId, status, date, page, limit,
}) => {
    if (!userId) {
        throw new AppError("Authenticated user ID is required", 401, "UNAUTHORIZED");
    }

    const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);
    const employee = await Employee.findOne({ tenantId, userId }).lean();

    if (!employee) {
        throw new AppError("Employee profile not found", 404, "NOT_FOUND");
    }

    return getAttendancesService({
        tenantId,
        tenantConnection,
        employeeId: employee._id,
        status,
        date,
        page,
        limit,
    });
};

export default getMyAttendanceService;
