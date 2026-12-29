import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import { leaveSchema } from "../models/leaveModel.js";
import { employeeSchema } from "../../employees/models/employeeModel.js";
import AppError from "../../../core/errors/appError.js";

const updateLeaveService = async ({
    tenantId, tenantConnection, leaveId, employeeId, leaveType, startDate, endDate, reason, userId
}) => {
    if (!mongoose.Types.ObjectId.isValid(leaveId)) {
        throw new AppError(
            "Invalid leave ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Leave = getTenantModel(tenantConnection, "Leave", leaveSchema);
    const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);

    const leave = await Leave.findOne({ _id: leaveId, tenantId });

    if (!leave) {
        throw new AppError(
            "Leave not found",
            404,
            "NOT_FOUND"
        );
    }

    let ownEmployee;
    if (userId) {
        ownEmployee = await Employee.findOne({ tenantId, userId });
        if (!ownEmployee || leave.employeeId.toString() !== ownEmployee._id.toString()) {
            throw new AppError("Leave not found", 404, "NOT_FOUND");
        }
    }

    if (leave.status !== "pending") {
        throw new AppError(
            "Only pending leave requests can be updated",
            400,
            "INVALID_OPERATION"
        );
    }

    if (employeeId !== undefined) {
        if (ownEmployee && employeeId.toString() !== ownEmployee._id.toString()) {
            throw new AppError("Employees may only update their own leave", 403, "FORBIDDEN");
        }
        if (!mongoose.Types.ObjectId.isValid(employeeId)) {
            throw new AppError(
                "Invalid employee ID",
                400,
                "VALIDATION_ERROR"
            );
        }

        const employee = await Employee.findOne({ _id: employeeId, tenantId });

        if (!employee) {
            throw new AppError(
                "Employee not found",
                404,
                "NOT_FOUND"
            );
        }

        leave.employeeId = employeeId;
    }

    if (leaveType !== undefined) {
        leave.leaveType = leaveType;
    }

    const newStartDate = startDate !== undefined ? new Date(startDate) : leave.startDate;

    const newEndDate = endDate !== undefined ? new Date(endDate) : leave.endDate;

    if (Number.isNaN(newStartDate.getTime()) || Number.isNaN(newEndDate.getTime())) {
        throw new AppError(
            "Invalid start date or end date",
            400,
            "VALIDATION_ERROR"
        );
    }

    if (newStartDate > newEndDate) {
        throw new AppError(
            "End date cannot be before start date",
            400,
            "VALIDATION_ERROR"
        );
    }

    newStartDate.setHours(0, 0, 0, 0);
    newEndDate.setHours(0, 0, 0, 0);

    const millisecondsPerDay = 1000 * 60 * 60 * 24;

    const totalDays = Math.floor((newEndDate.getTime() - newStartDate.getTime()) / millisecondsPerDay) + 1;

    leave.startDate = newStartDate;
    leave.endDate = newEndDate;
    leave.totalDays = totalDays;

    if (reason !== undefined) {
        leave.reason = reason;
    }

    await leave.save();

    return leave;
};

export default updateLeaveService;