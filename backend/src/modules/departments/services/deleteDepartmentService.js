import AppError from "../../../core/errors/appError.js";
import ERROR_CODES from "../../../core/errors/errorCodes.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";

import { departmentSchema } from "../models/departmentModel.js";

const deleteDepartmentService = async ({
    tenantId, tenantConnection, departmentId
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

    // For now, physically delete the department because Employee/other dependent modules are not implemented yet.
    // Before production, this should be changed to a dependency-aware soft-delete/archive strategy.
    await Department.deleteOne({ _id: departmentId, tenantId });
    return { departmentId };
};

export default deleteDepartmentService;