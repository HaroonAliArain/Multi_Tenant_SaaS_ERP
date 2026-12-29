import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { employeeSchema } from "../models/employeeModel.js";
import { departmentSchema } from "../../departments/models/departmentModel.js";
import { designationSchema } from "../../designations/models/designationModel.js";

import AppError from "../../../core/errors/appError.js";

const updateEmployeeService = async ({
    tenantId, tenantConnection, employeeId, data
}) => {
    if (!mongoose.isValidObjectId(employeeId)) {
        throw new AppError(
            "Invalid employee ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);
    const Department = getTenantModel(tenantConnection, "Department", departmentSchema);
    const Designation = getTenantModel(tenantConnection, "Designation", designationSchema);

    // Find employee inside the authenticated tenant.
    const employee = await Employee.findOne({ _id: employeeId, tenantId });

    if (!employee) {
        throw new AppError(
            "Employee not found",
            404,
            "NOT_FOUND"
        );
    }

    if (data.departmentId) {
        if (!mongoose.isValidObjectId(data.departmentId)) {
            throw new AppError(
                "Invalid department ID",
                400,
                "VALIDATION_ERROR"
            );
        }

        const department = await Department.findOne({ _id: data.departmentId, tenantId });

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
    }

    // Validate designation when either designationId or departmentId is supplied.
    if (data.designationId || data.departmentId) {
        const departmentId = data.departmentId || employee.departmentId;
        const designationId = data.designationId || employee.designationId;

        if (!mongoose.isValidObjectId(designationId)) {
            throw new AppError(
                "Invalid designation ID",
                400,
                "VALIDATION_ERROR"
            );
        }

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

        if (designation.departmentId.toString() !== departmentId.toString()) {
            throw new AppError(
                "Designation does not belong to the selected department",
                400,
                "VALIDATION_ERROR"
            );
        }
    }

    // Validate manager if supplied.
    if (data.managerId) {
        if (!mongoose.isValidObjectId(data.managerId)) {
            throw new AppError(
                "Invalid manager ID",
                400,
                "VALIDATION_ERROR"
            );
        }

        const manager = await Employee.findOne({ _id: data.managerId, tenantId });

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

        if (manager._id.toString() === employee._id.toString()) {
            throw new AppError(
                "Employee cannot be their own manager",
                400,
                "VALIDATION_ERROR"
            );
        }
    }

    // Validate joining date.
    if (data.joiningDate) {
        const parsedJoiningDate = new Date(data.joiningDate);

        if (Number.isNaN(parsedJoiningDate.getTime())) {
            throw new AppError(
                "Invalid joining date",
                400,
                "VALIDATION_ERROR"
            );
        }

        data.joiningDate = parsedJoiningDate;
    }

    // 
    const allowedFields = [
        "phone", "profilePhoto", "departmentId", "designationId", "managerId", "joiningDate", "salary", "salaryType", "employmentType", "address", "emergencyContact", "documents"
    ];

    for (const field of allowedFields) {
        if (Object.prototype.hasOwnProperty.call(data, field)) {
            employee[field] = data[field];
        }
    }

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

export default updateEmployeeService;