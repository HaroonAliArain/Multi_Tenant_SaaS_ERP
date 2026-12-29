import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import { employeeSchema } from "../models/employeeModel.js";

import AppError from "../../../core/errors/appError.js";

const updateEmployeeStatusService = async ({
    tenantId, tenantConnection, employeeId, status,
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

    // Find employee only inside authenticated tenant.
    const employee = await Employee.findOne({ _id: employeeId, tenantId });

    if (!employee) {
        throw new AppError(
            "Employee not found",
            404,
            "NOT_FOUND"
        );
    }

    // Prevent unnecessary update.
    if (employee.status === status) {
        throw new AppError(
            `Employee is already ${status}`,
            400,
            "VALIDATION_ERROR"
        );
    }

    employee.status = status;

    await employee.save();

    return {
        employeeId: employee._id,
        tenantId: employee.tenantId,
        userId: employee.userId,
        phone: employee.phone,
        profilePhoto: employee.profilePhoto,
        departmentId: employee.departmentId,
        designationId: employee.designationId,
        managerId: employee.managerId,
        employeeCode: employee.employeeCode,
        joiningDate: employee.joiningDate,
        salary: employee.salary,
        salaryType: employee.salaryType,
        employmentType: employee.employmentType,
        status: employee.status,
        address: employee.address,
        emergencyContact: employee.emergencyContact,
        documents: employee.documents,
        createdAt: employee.createdAt,
        updatedAt: employee.updatedAt,
    };
};

export default updateEmployeeStatusService;