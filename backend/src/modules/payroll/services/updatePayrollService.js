import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { payrollSchema } from "../models/payrollModel.js";

import AppError from "../../../core/errors/appError.js";

const updatePayrollService = async ({
    tenantId, tenantConnection, payrollId, month, year, basicSalary, allowances, deductions, overtimePay, totalDaysWorked, totalLeaves
}) => {
    if (!mongoose.Types.ObjectId.isValid(payrollId)) {
        throw new AppError(
            "Invalid payroll ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Payroll = getTenantModel(tenantConnection, "Payroll", payrollSchema);

    const payroll = await Payroll.findOne({ _id: payrollId, tenantId });

    if (!payroll) {
        throw new AppError(
            "Payroll not found",
            404,
            "NOT_FOUND"
        );
    }

    if (payroll.status === "paid") {
        throw new AppError(
            "Paid payroll cannot be updated",
            400,
            "INVALID_OPERATION"
        );
    }

    const updatedMonth = month !== undefined ? month : payroll.month;
    const updatedYear = year !== undefined ? year : payroll.year;
    const updatedBasicSalary = basicSalary !== undefined ? basicSalary : payroll.basicSalary;
    const updatedAllowances = allowances !== undefined ? allowances : payroll.allowances;
    const updatedDeductions = deductions !== undefined ? deductions : payroll.deductions;
    const updatedOvertimePay = overtimePay !== undefined ? overtimePay : payroll.overtimePay;
    const updatedTotalDaysWorked = totalDaysWorked !== undefined ? totalDaysWorked : payroll.totalDaysWorked;
    const updatedTotalLeaves = totalLeaves !== undefined ? totalLeaves : payroll.totalLeaves;

    const duplicatePayroll = await Payroll.findOne({
        tenantId,
        employeeId: payroll.employeeId,
        month: updatedMonth,
        year: updatedYear,
        _id: { $ne: payrollId },
    });

    if (duplicatePayroll) {
        throw new AppError(
            "Payroll already exists for this employee and month",
            409,
            "CONFLICT"
        );
    }

    const netSalary = updatedBasicSalary + updatedAllowances + updatedOvertimePay - updatedDeductions;

    if (netSalary < 0) {
        throw new AppError(
            "Net salary cannot be negative",
            400,
            "VALIDATION_ERROR"
        );
    }

    payroll.month = updatedMonth;
    payroll.year = updatedYear;
    payroll.basicSalary = updatedBasicSalary;
    payroll.allowances = updatedAllowances;
    payroll.deductions = updatedDeductions;
    payroll.overtimePay = updatedOvertimePay;
    payroll.totalDaysWorked = updatedTotalDaysWorked;
    payroll.totalLeaves = updatedTotalLeaves;
    payroll.netSalary = netSalary;

    await payroll.save();

    return payroll;
};

export default updatePayrollService;