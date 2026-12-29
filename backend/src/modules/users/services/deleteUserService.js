import AppError from "../../../core/errors/appError.js";
import ERROR_CODES from "../../../core/errors/errorCodes.js";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { userSchema } from "../models/userModel.js";

const deleteUserService = async ({
    tenantId, tenantConnection, userId, currentUserId,
}) => {
    if (!tenantId || !tenantConnection) {
        throw new AppError(
            "Tenant context is required",
            401,
            ERROR_CODES.UNAUTHORIZED
        );
    }

    // Prevent a user from deleting their own account.
    if (currentUserId === userId) {
        throw new AppError(
            "You cannot delete your own account",
            403,
            ERROR_CODES.FORBIDDEN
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

    await User.deleteOne({ _id: userId, tenantId });

    return { userId: user._id };
};

export default deleteUserService;