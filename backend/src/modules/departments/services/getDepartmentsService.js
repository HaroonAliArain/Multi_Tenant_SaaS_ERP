import AppError from "../../../core/errors/appError.js";
import ERROR_CODES from "../../../core/errors/errorCodes.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";

import { departmentSchema } from "../models/departmentModel.js";

const getDepartmentsService = async ({
    tenantId, tenantConnection,
}) => {
    if (!tenantId || !tenantConnection) {
        throw new AppError(
            "Tenant context is required",
            401,
            ERROR_CODES.UNAUTHORIZED
        );
    }

    const Department = getTenantModel(tenantConnection, "Department", departmentSchema);

    const departments = await Department.find({ tenantId })
        .sort({ createdAt: -1 })
        .lean();

    return departments.map((department) => ({
        departmentId: department._id,
        tenantId: department.tenantId,
        name: department.name,
        description: department.description,
        managerId: department.managerId,
        parentDepartmentId: department.parentDepartmentId,
        isActive: department.isActive,
        createdAt: department.createdAt,
        updatedAt: department.updatedAt,
    }));
};

export default getDepartmentsService;