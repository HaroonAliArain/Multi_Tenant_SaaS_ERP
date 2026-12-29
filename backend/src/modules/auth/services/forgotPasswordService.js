import crypto from "crypto";

import { userSchema } from "../../users/models/userModel.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";

const forgotPassword = async ({
    tenantConnection, tenantId, email
}) => {
    const User = getTenantModel(tenantConnection, "User", userSchema);

    const user = await User.findOne({
        tenantId,
        email: email.toLowerCase(),
    });

    if (!user) {
        return {
            message:
                "If an account exists with this email, a password reset link has been sent.",
        };
    }

    const resetToken = crypto
        .randomBytes(32)
        .toString("hex");

    const passwordResetToken = crypto
        .createHash("sha256")
        .update(resetToken)
        .digest("hex");

    const passwordResetExpiry = new Date(Date.now() + 15 * 60 * 1000);

    user.passwordResetToken = passwordResetToken;
    user.passwordResetExpiry = passwordResetExpiry;

    await user.save();

    return {
        message: "If an account exists with this email, a password reset link has been sent.",
        resetToken,
    };
};

export default forgotPassword;