import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import { leaveSchema } from "../models/leaveModel.js";
import { employeeSchema } from "../../employees/models/employeeModel.js";
import AppError from "../../../core/errors/appError.js";

const getLeaveService = async ({
    tenantId, tenantConnection, leaveId, userId
}) => {
    if (!mongoose.Types.ObjectId.isValid(leaveId)) {
        throw new AppError(
            "Invalid leave ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Leave = getTenantModel(tenantConnection, "Leave", leaveSchema);
    const filter = { _id: leaveId, tenantId };

    if (userId) {
        const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);
        const employee = await Employee.findOne({ tenantId, userId }).lean();

        if (!employee) {
            throw new AppError("Leave not found", 404, "NOT_FOUND");
        }

        filter.employeeId = employee._id;
    }

    const leave = await Leave.findOne(filter);

    if (!leave) {
        throw new AppError(
            "Leave not found",
            404,
            "NOT_FOUND"
        );
    }

    return leave;
};

export default getLeaveService;