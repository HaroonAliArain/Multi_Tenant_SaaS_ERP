import AppError from "../../../core/errors/appError.js";
import ERROR_CODES from "../../../core/errors/errorCodes.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";

import { departmentSchema } from "../../departments/models/departmentModel.js";
import { designationSchema } from "../models/designationModel.js";

const createDesignationService = async ({
    tenantId, tenantConnection, title, departmentId, level
}) => {
    if (!tenantId || !tenantConnection) {
        throw new AppError(
            "Tenant context is required",
            401,
            ERROR_CODES.UNAUTHORIZED
        );
    }

    const Department = getTenantModel(tenantConnection, "Department", departmentSchema);
    const Designation = getTenantModel(tenantConnection, "Designation", designationSchema);

    const department = await Department.findOne({ _id: departmentId, tenantId });

    if (!department) {
        throw new AppError(
            "Department not found",
            404,
            ERROR_CODES.NOT_FOUND
        );
    }

    // Prevent duplicate designation titles inside the same tenant.
    const existingDesignation = await Designation.findOne({ tenantId, title });

    if (existingDesignation) {
        throw new AppError(
            "Designation already exists",
            409,
            ERROR_CODES.VALIDATION_ERROR
        );
    }

    const designation = await Designation.create({
        tenantId,
        title,
        departmentId,
        level,
        isActive: true,
    });

    return {
        designationId: designation._id,
        tenantId: designation.tenantId,
        title: designation.title,
        departmentId: designation.departmentId,
        level: designation.level,
        isActive: designation.isActive,
        createdAt: designation.createdAt,
    };
};

export default createDesignationService;