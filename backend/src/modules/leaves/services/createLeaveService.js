import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import { employeeSchema } from "../../employees/models/employeeModel.js";
import { leaveSchema } from "../models/leaveModel.js";
import AppError from "../../../core/errors/appError.js";

import createNotificationService from "../../notifications/services/createNotificationService.js";

const createLeaveService = async ({
    tenantId, tenantConnection, userId, employeeId, leaveType, startDate, endDate, reason
}) => {
    if (!userId && !mongoose.Types.ObjectId.isValid(employeeId)) {
        throw new AppError(
            "Invalid employee ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);
    const Leave = getTenantModel(tenantConnection, "Leave", leaveSchema);

    const employee = userId
        ? await Employee.findOne({ tenantId, userId })
        : await Employee.findOne({ _id: employeeId, tenantId });

    if (!employee) {
        throw new AppError(
            "Employee not found",
            404,
            "NOT_FOUND"
        );
    }
    employeeId = employee._id;

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
        throw new AppError(
            "Invalid start date or end date",
            400,
            "VALIDATION_ERROR"
        );
    }

    if (start > end) {
        throw new AppError(
            "End date cannot be before start date",
            400,
            "VALIDATION_ERROR"
        );
    }

    start.setHours(0, 0, 0, 0);
    end.setHours(0, 0, 0, 0);

    const millisecondsPerDay = 1000 * 60 * 60 * 24;

    const totalDays = Math.floor((end.getTime() - start.getTime()) / millisecondsPerDay) + 1;

    const leave = await Leave.create({
        tenantId,
        employeeId,
        leaveType,
        startDate: start,
        endDate: end,
        totalDays,
        reason,
        status: "pending",
        approvedBy: null,
        approvalNote: null,
        appliedAt: new Date(),
    });


    // Notify employee's manager
    if (employee.managerId) {
        const managerEmployee = await Employee.findOne({ _id: employee.managerId, tenantId });

        if (managerEmployee) {
            await createNotificationService({
                tenantConnection,
                tenantId,
                userId: managerEmployee.userId,
                title: "New Leave Request",
                message: "An employee has submitted a new leave request.",
                type: "leave",
                referenceId: leave._id,
                referenceType: "Leave",
            });
        }
    }

    return leave;
};

export default createLeaveService;