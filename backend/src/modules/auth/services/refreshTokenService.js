import { verifyRefreshToken, generateAccessToken, generateRefreshToken } from "../../../core/utils/jwt.js";

import { userSchema } from "../../users/models/userModel.js";
import { refreshSessionSchema } from "../models/refreshSessionModel.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";

import resolveTenant from "../../tenant/services/tenantResolverService.js";

import hashToken from "../../../core/utils/tokenHash.js";
import AppError from "../../../core/errors/appError.js";
import ERROR_CODES from "../../../core/errors/errorCodes.js";

const refreshAccessToken = async ({ refreshToken }) => {
    let decodedToken;

    try {
        decodedToken = verifyRefreshToken(refreshToken);
    } catch (error) {
        throw new AppError(
            "Invalid or expired refresh token",
            401,
            ERROR_CODES.UNAUTHORIZED
        );
    }

    if (!decodedToken.userId || !decodedToken.tenantId || !decodedToken.role) {
        throw new AppError(
            "Invalid refresh token",
            401,
            ERROR_CODES.UNAUTHORIZED
        );
    }

    // Resolve tenant using tenantId from the verified JWT.
    const { connection } = await resolveTenant(decodedToken.tenantId);

    const User = getTenantModel(connection, "User", userSchema);
    const RefreshSession = getTenantModel(connection, "RefreshSession", refreshSessionSchema);

    const tokenHash = hashToken(refreshToken);

    const refreshSession = await RefreshSession.findOne({
        userId: decodedToken.userId,
        tenantId: decodedToken.tenantId,
        tokenHash,
        revokedAt: null,
    });

    if (!refreshSession) {
        throw new AppError(
            "Invalid or revoked refresh token",
            401,
            ERROR_CODES.UNAUTHORIZED
        );
    }

    if (refreshSession.expiresAt <= new Date()) {
        throw new AppError(
            "Refresh token has expired",
            401,
            ERROR_CODES.UNAUTHORIZED
        );
    }

    const user = await User.findOne({
        _id: decodedToken.userId,
        tenantId: decodedToken.tenantId,
    });

    if (!user) {
        throw new AppError(
            "Invalid refresh token",
            401,
            ERROR_CODES.UNAUTHORIZED
        );
    }

    if (!user.isActive) {
        throw new AppError(
            "Your account is inactive",
            403,
            ERROR_CODES.FORBIDDEN
        );
    }

    if (user.role === "company_owner" && decodedToken.mfaVerified !== true) {
        throw new AppError(
            "Sign in again and complete multi-factor authentication",
            401,
            ERROR_CODES.UNAUTHORIZED
        );
    }

    // Rotate refresh session.
    refreshSession.revokedAt = new Date();
    refreshSession.lastUsedAt = new Date();

    await refreshSession.save();

    const tokenPayload = {
        userId: user._id.toString(),
        tenantId: user.tenantId,
        role: user.role,
        accountType: "user",
        mfaVerified: user.role === "company_owner",
    };

    const accessToken = generateAccessToken(tokenPayload);
    const newRefreshToken = generateRefreshToken(tokenPayload);

    const newTokenHash = hashToken(newRefreshToken);

    await RefreshSession.create({
        userId: user._id,
        tenantId: user.tenantId,
        tokenHash: newTokenHash,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000 )
    });

    return { accessToken, refreshToken: newRefreshToken };
};

export default refreshAccessToken;