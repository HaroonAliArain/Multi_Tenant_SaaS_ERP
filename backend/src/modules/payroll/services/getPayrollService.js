import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { payrollSchema } from "../models/payrollModel.js";
import { employeeSchema } from "../../employees/models/employeeModel.js";

import AppError from "../../../core/errors/appError.js";

const getPayrollService = async ({
    tenantId, tenantConnection, payrollId, userId, userRole,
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

    if (userRole === "employee") {
        const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);
        const employee = await Employee.findOne({
            _id: payroll.employeeId,
            tenantId,
            userId,
        }).select("_id").lean();
        if (!employee) {
            throw new AppError("Payroll not found", 404, "NOT_FOUND");
        }
    }

    return payroll;
};

export default getPayrollService;