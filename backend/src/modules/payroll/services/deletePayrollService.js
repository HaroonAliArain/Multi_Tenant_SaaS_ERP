import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { payrollSchema } from "../models/payrollModel.js";

import AppError from "../../../core/errors/appError.js";

const deletePayrollService = async ({
    tenantId, tenantConnection, payrollId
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
            "Paid payroll cannot be deleted",
            400,
            "INVALID_OPERATION"
        );
    }

    await Payroll.deleteOne({ _id: payrollId, tenantId });

    return payroll;
};

export default deletePayrollService;