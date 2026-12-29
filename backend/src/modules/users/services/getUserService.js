import AppError from "../../../core/errors/appError.js";
import ERROR_CODES from "../../../core/errors/errorCodes.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";

import { userSchema } from "../models/userModel.js";

const getUserService = async ({
    tenantId, tenantConnection, userId
}) => {
    if (!tenantId || !tenantConnection) {
        throw new AppError(
            "Tenant context is required",
            401,
            ERROR_CODES.UNAUTHORIZED
        );
    }

    const User = getTenantModel(tenantConnection, "User", userSchema);

    const user = await User.findOne({ _id: userId, tenantId })
        .select("_id tenantId firstName lastName email role employeeId isActive lastLogin createdAt updatedAt")
        .lean();

    if (!user) {
        throw new AppError(
            "User not found",
            404,
            ERROR_CODES.NOT_FOUND
        );
    }

    return {
        userId: user._id,
        tenantId: user.tenantId,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        employeeId: user.employeeId,
        isActive: user.isActive,
        lastLogin: user.lastLogin,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
    };
};

export default getUserService;