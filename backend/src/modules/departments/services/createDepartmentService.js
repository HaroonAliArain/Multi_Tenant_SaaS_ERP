import AppError from "../../../core/errors/appError.js";
import ERROR_CODES from "../../../core/errors/errorCodes.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";

import { departmentSchema } from "../models/departmentModel.js";

const createDepartmentService = async ({
    tenantId, tenantConnection, name, description, managerId, parentDepartmentId,
}) => {
    if (!tenantId || !tenantConnection) {
        throw new AppError(
            "Tenant context is required",
            401,
            ERROR_CODES.UNAUTHORIZED
        );
    }

    const Department = getTenantModel(tenantConnection, "Department", departmentSchema);

    // Check duplicate department name inside this tenant.
    const existingDepartment = await Department.findOne({ tenantId, name });

    if (existingDepartment) {
        throw new AppError(
            "Department already exists",
            409,
            ERROR_CODES.VALIDATION_ERROR
        );
    }

    // Validate parent department belongs to the same tenant.
    if (parentDepartmentId) {
        const parentDepartment = await Department.findOne({ _id: parentDepartmentId, tenantId });

        if (!parentDepartment) {
            throw new AppError(
                "Parent department not found",
                404,
                ERROR_CODES.NOT_FOUND
            );
        }
    }

    // Manager validation will be added when Employee module is implemented.
    const department = await Department.create({
        tenantId,
        name,
        description: description || "",
        managerId: managerId || null,
        parentDepartmentId: parentDepartmentId || null,
    });

    return {
        departmentId: department._id,
        tenantId: department.tenantId,
        name: department.name,
        description: department.description,
        managerId: department.managerId,
        parentDepartmentId: department.parentDepartmentId,
        isActive: department.isActive,
        createdAt: department.createdAt,
    };
};

export default createDepartmentService;