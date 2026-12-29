import bcrypt from "bcryptjs";

import AppError from "../../../core/errors/appError.js";
import ERROR_CODES from "../../../core/errors/errorCodes.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";

import { userSchema } from "../models/userModel.js";

const createUserService = async ({
    tenantId, tenantConnection, firstName, lastName, email, password, role
}) => {
    if (!tenantId || !tenantConnection) {
        throw new AppError(
            "Tenant context is required",
            401,
            ERROR_CODES.UNAUTHORIZED
        );
    }

    // The company owner can create company-level users, but never a platform super_admin.
    if (role === "super_admin") {
        throw new AppError(
            "You cannot create a super admin",
            403,
            ERROR_CODES.FORBIDDEN
        );
    }

    const User = getTenantModel(tenantConnection, "User", userSchema);

    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await User.findOne({
        tenantId,
        email: normalizedEmail,
    });

    if (existingUser) {
        throw new AppError(
            "A user with this email already exists in this tenant",
            409,
            ERROR_CODES.VALIDATION_ERROR
        );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await User.create({
        tenantId,
        firstName,
        lastName,
        email: normalizedEmail,
        passwordHash,
        role,
    });

    return {
        userId: user._id,
        tenantId: user.tenantId,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
    };
};

export default createUserService;