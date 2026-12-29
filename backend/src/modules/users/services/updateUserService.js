import AppError from "../../../core/errors/appError.js";
import ERROR_CODES from "../../../core/errors/errorCodes.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";

import { userSchema } from "../models/userModel.js";

const updateUserService = async ({
    tenantId, tenantConnection, userId, updateData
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

    if (updateData.email) {
        const normalizedEmail = updateData.email.toLowerCase().trim();

        const existingUser = await User.findOne({
            tenantId,
            email: normalizedEmail,
            _id: { $ne: userId },
        });

        if (existingUser) {
            throw new AppError(
                "A user with this email already exists in this tenant",
                409,
                ERROR_CODES.VALIDATION_ERROR
            );
        }

        updateData.email = normalizedEmail;
    }

    Object.assign(user, updateData);
    await user.save();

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

export default updateUserService;