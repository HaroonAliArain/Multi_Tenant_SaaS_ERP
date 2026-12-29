import AppError from "../../../core/errors/appError.js";
import ERROR_CODES from "../../../core/errors/errorCodes.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";

import { userSchema } from "../models/userModel.js";

const updateUserStatusService = async ({
    tenantId, tenantConnection, userId, isActive,
}) => {
    if (!tenantId || !tenantConnection) {
        throw new AppError(
            "Tenant context is required",
            401,
            ERROR_CODES.UNAUTHORIZED
        );
    }

    const User = getTenantModel(tenantConnection, "User", userSchema);
    const user = await User.findOne({ _id: userId, tenantId });

    if (!user) {
        throw new AppError(
            "User not found",
            404,
            ERROR_CODES.NOT_FOUND
        );
    }

    user.isActive = isActive;
    await user.save();

    return {
        userId: user._id,
        tenantId: user.tenantId,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        updatedAt: user.updatedAt,
    };
};

export default updateUserStatusService;