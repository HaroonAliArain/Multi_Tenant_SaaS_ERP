import crypto from "crypto";
import bcrypt from "bcryptjs";

import { userSchema } from "../../users/models/userModel.js";
import { refreshSessionSchema } from "../models/refreshSessionModel.js";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import AppError from "../../../core/errors/appError.js";
import ERROR_CODES from "../../../core/errors/errorCodes.js";

const resetPassword = async ({
    tenantConnection, tenantId, email, resetToken, newPassword
}) => {
    const User = getTenantModel(tenantConnection, "User", userSchema);
    const RefreshSession = getTenantModel(tenantConnection, "RefreshSession", refreshSessionSchema);

    const passwordResetToken = crypto
        .createHash("sha256")
        .update(resetToken)
        .digest("hex");

    const user = await User.findOne({ tenantId, email: email.toLowerCase()})
        .select("+passwordHash +passwordResetToken +passwordResetExpiry");

    if (!user) {
        throw new AppError(
            "Invalid or expired password reset token",
            400,
            ERROR_CODES.VALIDATION_ERROR
        );
    }

    if (user.passwordResetToken !== passwordResetToken) {
        throw new AppError(
            "Invalid or expired password reset token",
            400,
            ERROR_CODES.VALIDATION_ERROR
        );
    }

    if (!user.passwordResetExpiry || user.passwordResetExpiry <= new Date()) {
        throw new AppError(
            "Invalid or expired password reset token",
            400,
            ERROR_CODES.VALIDATION_ERROR
        );
    }

    user.passwordHash = await bcrypt.hash(newPassword, 12);

    user.passwordResetToken = null;
    user.passwordResetExpiry = null;

    await user.save();

    await RefreshSession.updateMany(
        {
            userId: user._id,
            tenantId: user.tenantId,
            revokedAt: null,
        },
        {
            $set: { revokedAt: new Date()},
        }
    );

    return { passwordReset: true };
};

export default resetPassword;