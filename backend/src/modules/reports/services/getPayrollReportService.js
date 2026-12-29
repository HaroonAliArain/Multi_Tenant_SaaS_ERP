import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { payrollSchema } from "../../payroll/models/payrollModel.js";

import AppError from "../../../core/errors/appError.js";

const getPayrollReportService = async ({
    tenantId, tenantConnection, employeeId, month, year, status
}) => {
    const Payroll = getTenantModel(tenantConnection, "Payroll", payrollSchema);

    const filter = { tenantId };

    if (employeeId !== undefined) {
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
        const payrollMonth = Number(month);

        if (!Number.isInteger(payrollMonth) || payrollMonth < 1 || payrollMonth > 12) {
            throw new AppError(
                "Invalid payroll month",
                400,
                "VALIDATION_ERROR"
            );
        }

        filter.month = payrollMonth;
    }

    if (year !== undefined) {
        const payrollYear = Number(year);

        if (!Number.isInteger(payrollYear) || payrollYear < 2000) {
            throw new AppError(
                "Invalid payroll year",
                400,
                "VALIDATION_ERROR"
            );
        }

        filter.year = payrollYear;
    }

    if (status !== undefined) {
        const allowedStatuses = ["draft", "processed", "paid"];

        if (!allowedStatuses.includes(status)) {
            throw new AppError(
                "Invalid payroll status",
                400,
                "VALIDATION_ERROR"
            );
        }

        filter.status = status;
    }

    const payrollRecords = await Payroll.find(filter)
        .sort({ year: 1, month: 1 })
        .lean();

    const summary = {
        totalRecords: payrollRecords.length,
        draft: 0,
        processed: 0,
        paid: 0,
        basicSalary: 0,
        allowances: 0,
        deductions: 0,
        overtimePay: 0,
        netSalary: 0,
        totalDaysWorked: 0,
        totalLeaves: 0,
    };

    payrollRecords.forEach((record) => {
        if (record.status === "draft") {
            summary.draft += 1;
        }

        if (record.status === "processed") {
            summary.processed += 1;
        }

        if (record.status === "paid") {
            summary.paid += 1;
        }

        summary.basicSalary += record.basicSalary || 0;
        summary.allowances += record.allowances || 0;
        summary.deductions += record.deductions || 0;
        summary.overtimePay += record.overtimePay || 0;
        summary.netSalary += record.netSalary || 0;
        summary.totalDaysWorked += record.totalDaysWorked || 0;
        summary.totalLeaves += record.totalLeaves || 0;
    });

    return {
        filters: {
            employeeId: employeeId || null,
            month: month !== undefined ? Number(month) : null,
            year: year !== undefined ? Number(year) : null,
            status: status || null,
        },
        summary,
        records: payrollRecords,
    };
};

export default getPayrollReportService;