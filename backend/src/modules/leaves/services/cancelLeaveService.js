import mongoose from "mongoose";
import getTenantModel from "../../../core/utils/getTenantModel.js";
import { leaveSchema } from "../models/leaveModel.js";
import { employeeSchema } from "../../employees/models/employeeModel.js";
import AppError from "../../../core/errors/appError.js";

const cancelLeaveService = async ({ tenantId, tenantConnection, leaveId, userId }) => {
    if (!mongoose.isValidObjectId(leaveId)) {
        throw new AppError("Invalid leave ID", 400, "VALIDATION_ERROR");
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
        throw new AppError("Leave not found", 404, "NOT_FOUND");
    }
    if (leave.status !== "pending") {
        throw new AppError("Only pending leave requests can be cancelled", 400, "INVALID_OPERATION");
    }

    const cancelledLeave = await Leave.findOneAndUpdate(
        { ...filter, status: "pending" },
        { $set: { status: "cancelled" } },
        { new: true }
    );

    if (!cancelledLeave) {
        throw new AppError("Only pending leave requests can be cancelled", 400, "INVALID_OPERATION");
    }

    return cancelledLeave;
};

export default cancelLeaveService;
