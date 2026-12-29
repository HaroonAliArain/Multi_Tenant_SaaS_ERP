import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { employeeSchema } from "../models/employeeModel.js";
import { departmentSchema } from "../../departments/models/departmentModel.js";
import { designationSchema } from "../../designations/models/designationModel.js";
import { userSchema } from "../../users/models/userModel.js";

import AppError from "../../../core/errors/appError.js";

const getEmployeeService = async ({
    tenantId, tenantConnection, employeeId
}) => {
    if (!mongoose.isValidObjectId(employeeId)) {
        throw new AppError(
            "Invalid employee ID",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);
    let Department = null;
    let Designation = null;
    let User = null;
    try {
        Department = getTenantModel(tenantConnection, "Department", departmentSchema);
    } catch {
        Department = null;
    }
    try {
        Designation = getTenantModel(tenantConnection, "Designation", designationSchema);
    } catch {
        Designation = null;
    }
    try {
        User = getTenantModel(tenantConnection, "User", userSchema);
    } catch {
        User = null;
    }

    const employee = await Employee.findOne({ _id: employeeId, tenantId })
        .lean();

    if (!employee) {
        throw new AppError(
            "Employee not found",
            404,
            "NOT_FOUND"
        );
    }

    const [u, d, ds] = await Promise.all([
        User && employee.userId ? User.findOne({ tenantId, _id: employee.userId }).select("_id firstName lastName email role profilePhoto").lean().catch(() => null) : null,
        Department && employee.departmentId ? Department.findOne({ tenantId, _id: employee.departmentId }).select("_id name").lean().catch(() => null) : null,
        Designation && employee.designationId ? Designation.findOne({ tenantId, _id: employee.designationId }).select("_id title").lean().catch(() => null) : null,
    ]);

    const fullName = u ? `${u.firstName || ""} ${u.lastName || ""}`.trim() : "";

    return {
        _id: employee._id,
        id: employee._id,
        employeeId: employee._id,
        tenantId: employee.tenantId,
        userId: u ? {
            _id: u._id,
            id: u._id,
            firstName: u.firstName,
            lastName: u.lastName,
            name: fullName || u.email,
            email: u.email,
            role: u.role,
            profilePhoto: u.profilePhoto || "",
        } : employee.userId,
        name: fullName || employee.name || "Employee",
        email: u?.email || employee.email || "",
        phone: employee.phone || "",
        profilePhoto: employee.profilePhoto || u?.profilePhoto || "",
        departmentId: d ? { _id: d._id, id: d._id, name: d.name } : employee.departmentId,
        designationId: ds ? { _id: ds._id, id: ds._id, title: ds.title } : employee.designationId,
        departmentName: d?.name || "",
        designationTitle: ds?.title || "",
        managerId: employee.managerId,
        employeeCode: employee.employeeCode,
        joiningDate: employee.joiningDate,
        salary: employee.salary,
        salaryType: employee.salaryType,
        employmentType: employee.employmentType,
        status: employee.status,
        address: employee.address || "",
        emergencyContact: employee.emergencyContact || null,
        documents: employee.documents || [],
        createdAt: employee.createdAt,
        updatedAt: employee.updatedAt,
    };
};

export default getEmployeeService;
