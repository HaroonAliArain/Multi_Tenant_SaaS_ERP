import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { employeeSchema } from "../models/employeeModel.js";
import { userSchema } from "../../users/models/userModel.js";
import { departmentSchema } from "../../departments/models/departmentModel.js";
import { designationSchema } from "../../designations/models/designationModel.js";

import AppError from "../../../core/errors/appError.js";

const createEmployeeService = async ({
    tenantId, tenantConnection, userId, phone, profilePhoto, departmentId, designationId, managerId, employeeCode, joiningDate, salary, salaryType, employmentType, status, address, emergencyContact, documents
}) => {
    const connection = tenantConnection;

    const Employee = getTenantModel(connection, "Employee", employeeSchema);
    const User = getTenantModel(connection, "User", userSchema);
    const Department = getTenantModel(connection, "Department", departmentSchema);
    const Designation = getTenantModel(connection, "Designation", designationSchema);

    // Validate ObjectIds before querying MongoDB.
    if (!mongoose.isValidObjectId(userId)) {
        throw new AppError(
            "Invalid user ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    if (!mongoose.isValidObjectId(departmentId)) {
        throw new AppError(
            "Invalid department ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    if (!mongoose.isValidObjectId(designationId)) {
        throw new AppError(
            "Invalid designation ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    if (managerId && !mongoose.isValidObjectId(managerId)) {
        throw new AppError(
            "Invalid manager ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    // Check User.
    const user = await User.findOne({ _id: userId, tenantId });

    if (!user) {
        throw new AppError(
            "User not found",
            404,
            "NOT_FOUND"
        );
    }

    // One User can have only one Employee profile.
    const existingEmployee = await Employee.findOne({ tenantId, userId });

    if (existingEmployee) {
        throw new AppError(
            "Employee profile already exists for this user",
            409,
            "CONFLICT"
        );
    }

    // Check Department.
    const department = await Department.findOne({ _id: departmentId, tenantId });

    if (!department) {
        throw new AppError(
            "Department not found",
            404,
            "NOT_FOUND"
        );
    }

    if (!department.isActive) {
        throw new AppError(
            "Department is inactive",
            400,
            "VALIDATION_ERROR"
        );
    }

    // Check Designation.
    const designation = await Designation.findOne({ _id: designationId, tenantId });

    if (!designation) {
        throw new AppError(
            "Designation not found",
            404,
            "NOT_FOUND"
        );
    }

    if (!designation.isActive) {
        throw new AppError(
            "Designation is inactive",
            400,
            "VALIDATION_ERROR"
        );
    }

    // Ensure designation belongs to selected department.
    if (designation.departmentId.toString() !== departmentId.toString()) {
        throw new AppError(
            "Designation does not belong to the selected department",
            400,
            "VALIDATION_ERROR"
        );
    }

    // Check Manager if supplied.
    if (managerId) {
        const manager = await Employee.findOne({ _id: managerId, tenantId });

        if (!manager) {
            throw new AppError(
                "Manager not found",
                404,
                "NOT_FOUND"
            );
        }

        if (manager.status !== "active") {
            throw new AppError(
                "Manager must be active",
                400,
                "VALIDATION_ERROR"
            );
        }
    }

    // Normalize employee code.
    const normalizedEmployeeCode = employeeCode.trim().toUpperCase();

    // Explicit duplicate check for a clean API response.
    const existingEmployeeCode = await Employee.findOne({ tenantId, employeeCode: normalizedEmployeeCode });

    if (existingEmployeeCode) {
        throw new AppError(
            "Employee code already exists",
            409,
            "CONFLICT"
        );
    }

    // Create Employee.
    const employee = await Employee.create({
        tenantId,
        userId,
        phone,
        profilePhoto,
        departmentId,
        designationId,
        managerId: managerId || null,
        employeeCode: normalizedEmployeeCode,
        joiningDate: new Date(joiningDate),
        salary,
        salaryType,
        employmentType,
        status,
        address,
        emergencyContact,
        documents,
    });

    // Keep User ↔ Employee relationship synchronized.
    await User.updateOne(
        { _id: userId, tenantId },
        { $set: { employeeId: employee._id }}
    );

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

export default createEmployeeService;