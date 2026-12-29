import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { payrollSchema } from "../models/payrollModel.js";
import { employeeSchema } from "../../employees/models/employeeModel.js";

import AppError from "../../../core/errors/appError.js";

const getPayrollsService = async ({
    tenantId, tenantConnection, month, year, employeeId, status, userId, userRole
}) => {
    const Payroll = getTenantModel(tenantConnection, "Payroll", payrollSchema);

    const filter = { tenantId };

    if (userRole === "employee") {
        const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);
        const employee = await Employee.findOne({ tenantId, userId }).select("_id").lean();
        if (!employee) {
            throw new AppError("Employee profile not found", 404, "NOT_FOUND");
        }
        filter.employeeId = employee._id;
    } else if (employeeId !== undefined) {
        if (!mongoose.Types.ObjectId.isValid(employeeId)) {
            throw new AppError(
                "Invalid employee ID",
                400,
                "VALIDATION_ERROR"
            );
        }

        filter.employeeId = employeeId;
    }

    if (month !== undefined) {
        const parsedMonth = Number(month);

        if (!Number.isInteger(parsedMonth) || parsedMonth < 1 || parsedMonth > 12) {
            throw new AppError(
                "Month must be between 1 and 12",
                400,
                "VALIDATION_ERROR"
            );
        }

        filter.month = parsedMonth;
    }

    if (year !== undefined) {
        const parsedYear = Number(year);

        if (!Number.isInteger(parsedYear) || parsedYear < 2000) {
            throw new AppError(
                "Invalid year",
                400,
                "VALIDATION_ERROR"
            );
        }

        filter.year = parsedYear;
    }

    if (status !== undefined) {
        const validStatuses = ["draft", "processed", "paid"];

        if (!validStatuses.includes(status)) {
            throw new AppError(
                "Invalid payroll status",
                400,
                "VALIDATION_ERROR"
            );
        }

        filter.status = status;
    }

    const payrolls = await Payroll.find(filter)
        .sort({
            year: -1,
            month: -1,
            createdAt: -1,
        });

    return payrolls;
};

export default getPayrollsService;