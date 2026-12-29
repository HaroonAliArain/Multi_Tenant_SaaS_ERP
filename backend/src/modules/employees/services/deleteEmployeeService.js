import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { employeeSchema } from "../models/employeeModel.js";
import { userSchema } from "../../users/models/userModel.js";

import AppError from "../../../core/errors/appError.js";

const deleteEmployeeService = async ({
    tenantId, tenantConnection, employeeId
}) => {
    // Validate Employee ID before querying MongoDB.
    if (!mongoose.isValidObjectId(employeeId)) {
        throw new AppError(
            "Invalid employee ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);
    const User = getTenantModel(tenantConnection, "User", userSchema);

    // Find employee inside authenticated tenant.
    const employee = await Employee.findOne({ _id: employeeId, tenantId });

    if (!employee) {
        throw new AppError(
            "Employee not found",
            404,
            "NOT_FOUND"
        );
    }

    await User.updateOne(
        { _id: employee.userId, tenantId },
        { $set: { employeeId: null } }
    );

    // Delete Employee.
    await Employee.deleteOne({ _id: employeeId, tenantId });
    return { employeeId: employee._id };
};

export default deleteEmployeeService;