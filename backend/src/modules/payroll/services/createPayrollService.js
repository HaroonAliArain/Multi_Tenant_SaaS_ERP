import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { payrollSchema } from "../models/payrollModel.js";
import { employeeSchema } from "../../employees/models/employeeModel.js";

import AppError from "../../../core/errors/appError.js";

const createPayrollService = async ({
    tenantId, tenantConnection, employeeId, month, year, basicSalary,
    allowances = 0,
    deductions = 0,
    overtimePay = 0,
    totalDaysWorked = 0,
    totalLeaves = 0,
}) => {
    if (!mongoose.Types.ObjectId.isValid(employeeId)) {
        throw new AppError(
            "Invalid employee ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Payroll = getTenantModel(tenantConnection, "Payroll", payrollSchema);
    const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);

    const employee = await Employee.findOne({ _id: employeeId, tenantId });

    if (!employee) {
        throw new AppError(
            "Employee not found",
            404,
            "NOT_FOUND"
        );
    }

    const existingPayroll = await Payroll.findOne({ tenantId, employeeId, month, year });

    if (existingPayroll) {
        throw new AppError(
            "Payroll already exists for this employee and month",
            409,
            "CONFLICT"
        );
    }

    const netSalary = basicSalary + allowances + overtimePay - deductions;

    if (netSalary < 0) {
        throw new AppError(
            "Net salary cannot be negative",
            400,
            "VALIDATION_ERROR"
        );
    }

    const payroll = await Payroll.create({
        tenantId,
        employeeId,
        month,
        year,
        basicSalary,
        allowances,
        deductions,
        overtimePay,
        totalDaysWorked,
        totalLeaves,
        netSalary,
        status: "draft",
    });

    return payroll;
};

export default createPayrollService;