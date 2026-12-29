import AppError from "../../../core/errors/appError.js";
import ERROR_CODES from "../../../core/errors/errorCodes.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";

import { departmentSchema } from "../models/departmentModel.js";

const updateDepartmentService = async ({
    tenantId, tenantConnection, departmentId, name, description, managerId, parentDepartmentId,
}) => {
    if (!tenantId || !tenantConnection) {
        throw new AppError(
            "Tenant context is required",
            401,
            ERROR_CODES.UNAUTHORIZED
        );
    }

    const Department = getTenantModel(tenantConnection, "Department", departmentSchema);

    const department = await Department.findOne({ _id: departmentId, tenantId });
    if (!department) {
        throw new AppError(
            "Department not found",
            404,
            ERROR_CODES.NOT_FOUND
        );
    }

    // Check duplicate name within the same tenant.
    if (name !== undefined && name !== department.name) {
        const existingDepartment = await Department.findOne({ tenantId, name, _id: { $ne: departmentId }});

        if (existingDepartment) {
            throw new AppError(
                "Department already exists",
                409,
                ERROR_CODES.VALIDATION_ERROR
            );
        }

        department.name = name;
    }

    if (description !== undefined) {
        department.description = description;
    }

    // Parent department validation
    if (parentDepartmentId !== undefined) {
        if (parentDepartmentId === departmentId) {
            throw new AppError(
                "A department cannot be its own parent",
                400,
                ERROR_CODES.VALIDATION_ERROR
            );
        }

        if (parentDepartmentId !== null) {
            const parentDepartment = await Department.findOne({ _id: parentDepartmentId, tenantId });

            if (!parentDepartment) {
                throw new AppError(
                    "Parent department not found",
                    404,
                    ERROR_CODES.NOT_FOUND
                );
            }
        }

        department.parentDepartmentId = parentDepartmentId;
    }

    // Manager validation will be implemented when the Employee module is available.
    if (managerId !== undefined) {
        department.managerId = managerId;
    }

    await department.save();

    return {
        departmentId: department._id,
        tenantId: department.tenantId,
        name: department.name,
        description: department.description,
        managerId: department.managerId,
        parentDepartmentId:
            department.parentDepartmentId,
        isActive: department.isActive,
        createdAt: department.createdAt,
        updatedAt: department.updatedAt,
    };
};

export default updateDepartmentService;