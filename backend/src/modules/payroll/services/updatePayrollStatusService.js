import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { payrollSchema } from "../models/payrollModel.js";
import { employeeSchema } from "../../employees/models/employeeModel.js";
import createNotificationService from "../../notifications/services/createNotificationService.js";

import AppError from "../../../core/errors/appError.js";

const updatePayrollStatusService = async ({
    tenantId, tenantConnection, payrollId, status
}) => {
    if (!mongoose.Types.ObjectId.isValid(payrollId)) {
        throw new AppError(
            "Invalid payroll ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Payroll = getTenantModel(tenantConnection, "Payroll", payrollSchema);
    const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);

    const payroll = await Payroll.findOne({ _id: payrollId, tenantId });

    if (!payroll) {
        throw new AppError(
            "Payroll not found",
            404,
            "NOT_FOUND"
        );
    }

    const currentStatus = payroll.status;

    const allowedTransitions = {
        draft: ["processed"],
        processed: ["paid"],
        paid: [],
    };

    if (!allowedTransitions[currentStatus].includes(status)) {
        throw new AppError(
            `Cannot change payroll status from ${currentStatus} to ${status}`,
            400,
            "INVALID_STATUS_TRANSITION"
        );
    }

    const employee = await Employee.findOne({ _id: payroll.employeeId, tenantId });

    if (!employee) {
        throw new AppError(
            "Employee not found",
            404,
            "NOT_FOUND"
        );
    }

    payroll.status = status;

    if (status === "paid") {
        payroll.paidAt = new Date();
    }

    await payroll.save();

    if (status === "processed") {
        await createNotificationService({
            tenantId,
            tenantConnection,
            userId: employee.userId,
            title: "Payroll Processed",
            message: `Your payroll for ${payroll.month}/${payroll.year} has been processed.`,
            type: "payroll",
            referenceId: payroll._id,
            referenceType: "Payroll"
        });
    }

    if (status === "paid") {
        await createNotificationService({
            tenantId,
            tenantConnection,
            userId: employee.userId,
            title: "Salary Paid",
            message: `Your salary for ${payroll.month}/${payroll.year} has been paid.`,
            type: "payroll",
            referenceId: payroll._id,
            referenceType: "Payroll"
        });
    }

    return payroll;
};

export default updatePayrollStatusService;