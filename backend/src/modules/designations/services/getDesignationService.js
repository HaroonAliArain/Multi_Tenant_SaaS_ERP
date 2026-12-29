import mongoose from "mongoose";

import AppError from "../../../core/errors/appError.js";
import ERROR_CODES from "../../../core/errors/errorCodes.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";

import { designationSchema } from "../models/designationModel.js";

const getDesignationService = async ({
    tenantId, tenantConnection, designationId
}) => {
    if (!mongoose.Types.ObjectId.isValid(designationId)) {
        throw new AppError(
            "Invalid designation ID",
            400,
            ERROR_CODES.VALIDATION_ERROR
        );
    }

    const Designation = getTenantModel(tenantConnection, "Designation", designationSchema);

    const designation = await Designation.findOne({ _id: designationId, tenantId })
        .lean();

    if (!designation) {
        throw new AppError(
            "Designation not found",
            404,
            ERROR_CODES.NOT_FOUND
        );
    }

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

export default getDesignationService;