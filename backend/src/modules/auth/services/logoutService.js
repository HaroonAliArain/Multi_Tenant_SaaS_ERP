import { refreshSessionSchema } from "../models/refreshSessionModel.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";

import hashToken from "../../../core/utils/tokenHash.js";

import AppError from "../../../core/errors/appError.js";
import ERROR_CODES from "../../../core/errors/errorCodes.js";

const logoutUser = async ({
    tenantConnection, refreshToken, userId, tenantId,
}) => {
    if (!refreshToken) {
        throw new AppError(
            "Refresh token is required",
            400,
            ERROR_CODES.VALIDATION_ERROR
        );
    }

    const RefreshSession = getTenantModel(
        tenantConnection,
        "RefreshSession",
        refreshSessionSchema
    );

    const tokenHash = hashToken(refreshToken);

    const session = await RefreshSession.findOne({
        tokenHash, userId, tenantId, revokedAt: null,
    });

    if (!session) {
        throw new AppError(
            "Invalid or already revoked refresh token",
            401,
            ERROR_CODES.UNAUTHORIZED
        );
    }

    session.revokedAt = new Date();
    await session.save();

    return { loggedOut: true };
};

export default logoutUser;