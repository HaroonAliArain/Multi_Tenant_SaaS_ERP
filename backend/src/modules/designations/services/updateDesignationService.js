import mongoose from "mongoose";

import AppError from "../../../core/errors/appError.js";
import ERROR_CODES from "../../../core/errors/errorCodes.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";

import { designationSchema } from "../models/designationModel.js";
import { departmentSchema } from "../../departments/models/departmentModel.js";

const updateDesignationService = async ({
    tenantId, tenantConnection, designationId, title, departmentId, level
}) => {
    if (!mongoose.Types.ObjectId.isValid(designationId)) {
        throw new AppError(
            "Invalid designation ID",
            400,
            ERROR_CODES.VALIDATION_ERROR
        );
    }

    const Designation = getTenantModel(tenantConnection, "Designation", designationSchema);
    const Department = getTenantModel(tenantConnection, "Department", departmentSchema);

    
    // Find designation inside authenticated tenant.
    const designation = await Designation.findOne({ _id: designationId, tenantId });

    if (!designation) {
        throw new AppError(
            "Designation not found",
            404,
            ERROR_CODES.NOT_FOUND
        );
    }

    // If departmentId is being changed, verify the department belongs to this tenant.
    if (departmentId !== undefined) {
        const department = await Department.findOne({ _id: departmentId, tenantId });

        if (!department) {
            throw new AppError(
                "Department not found",
                404,
                ERROR_CODES.NOT_FOUND
            );
        }

        designation.departmentId = departmentId;
    }

    // Check duplicate title inside tenant.
    if (title !== undefined && title !== designation.title) {
        const existingDesignation = await Designation.findOne({ tenantId, title, _id: { $ne: designationId}});

        if (existingDesignation) {
            throw new AppError(
                "Designation already exists",
                409,
                ERROR_CODES.VALIDATION_ERROR
            );
        }

        designation.title = title;
    }

    if (level !== undefined) {
        designation.level = level;
    }

    await designation.save();

    return {
        designationId: designation._id,
        tenantId: designation.tenantId,
        title: designation.title,
        departmentId: designation.departmentId,
        level: designation.level,
        isActive: designation.isActive,
        createdAt: designation.createdAt,
        updatedAt: designation.updatedAt,
    };
};

export default updateDesignationService;