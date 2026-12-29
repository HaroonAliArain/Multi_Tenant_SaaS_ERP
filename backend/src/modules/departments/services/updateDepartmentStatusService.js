import AppError from "../../../core/errors/appError.js";
import ERROR_CODES from "../../../core/errors/errorCodes.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";

import { departmentSchema } from "../models/departmentModel.js";

const updateDepartmentStatusService = async ({
    tenantId, tenantConnection, departmentId, isActive,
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

    department.isActive = isActive;
    await department.save();

    return {
        departmentId: department._id,
        tenantId: department.tenantId,
        name: department.name,
        description: department.description,
        managerId: department.managerId,
        parentDepartmentId: department.parentDepartmentId,
        isActive: department.isActive,
        createdAt: department.createdAt,
        updatedAt: department.updatedAt,
    };
};

export default updateDepartmentStatusService;