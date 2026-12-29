import bcrypt from "bcryptjs";

import { userSchema } from "../../users/models/userModel.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";

import AppError from "../../../core/errors/appError.js";
import ERROR_CODES from "../../../core/errors/errorCodes.js";

import { generateAccessToken, generateRefreshToken } from "../../../core/utils/jwt.js";

const registerUser = async ({
    tenantConnection, tenantId, firstName, lastName, email, password, role, employeeId
}) => {
    const User = getTenantModel(tenantConnection, "User", userSchema);

    const existingUser = await User.findOne({ tenantId, email });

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
        email,
        passwordHash,
        role,
        employeeId: employeeId || null,
    });

    const tokenPayload = {
        userId: user._id.toString(),
        tenantId: user.tenantId,
        role: user.role,
        accountType: "user",
    };

    if (user.role === "company_owner") {
        return {
            user: {
                id: user._id,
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
            },
            mfaSetupRequired: true,
            challengeToken: generateAccessToken({
                ...tokenPayload,
                mfaStage: "setup",
            }),
        };
    }

    const accessToken = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);

    return {
        user: {
            id: user._id,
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
        },
        accessToken,
        refreshToken,
    };
};

export default registerUser;