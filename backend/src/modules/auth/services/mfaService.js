import { userSchema } from "../../users/models/userModel.js";
import Admin from "../../admin/models/adminModel.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";
import ERROR_CODES from "../../../core/errors/errorCodes.js";
import {
    createOtpAuthUri,
    decryptMfaSecret,
    encryptMfaSecret,
    generateMfaSecret,
    generateRecoveryCodes,
    hashRecoveryCode,
    verifyTotp,
} from "../../../core/utils/mfa.js";
import { issueUserSession } from "./loginService.js";
import { issueAdminSession } from "../../admin/services/adminLoginService.js";

const SECRET_FIELDS = "+mfaSecretEncrypted +mfaEnrollmentExpiresAt +mfaRecoveryCodeHashes +lastMfaCounter";
const ENROLLMENT_WINDOW_MS = 10 * 60 * 1000;

const unauthorized = () => new AppError("Invalid or expired MFA code", 401, ERROR_CODES.UNAUTHORIZED);
const conflict = (message) => new AppError(message, 409, "CONFLICT");

const findTenantUser = (tenantConnection, tenantId, userId) => {
    const User = getTenantModel(tenantConnection, "User", userSchema);
    return User.findOne({ _id: userId, tenantId }).select(SECRET_FIELDS);
};

const findAdmin = (adminId) => Admin.findById(adminId).select(SECRET_FIELDS);

const requireTenantOwner = (user) => {
    if (!user || user.role !== "company_owner" || user.isActive === false) {
        throw unauthorized();
    }
};

const requireAdmin = (admin) => {
    if (!admin || admin.role !== "super_admin" || admin.isActive === false) {
        throw unauthorized();
    }
};

const beginEnrollment = async (account, accountName) => {
    if (account.mfaEnabled) {
        throw conflict("MFA is already enabled for this account");
    }

    // Reuse an in-progress enrollment secret so concurrent start calls
    // (for example React Strict Mode remounts) do not invalidate the UI secret.
    if (
        account.mfaSecretEncrypted
        && account.mfaEnrollmentExpiresAt
        && account.mfaEnrollmentExpiresAt.getTime() > Date.now()
    ) {
        const existingSecret = decryptMfaSecret(account.mfaSecretEncrypted);
        return {
            secret: existingSecret,
            otpauthUrl: createOtpAuthUri({ secret: existingSecret, accountName }),
            expiresAt: account.mfaEnrollmentExpiresAt,
        };
    }

    const secret = generateMfaSecret();
    account.mfaSecretEncrypted = encryptMfaSecret(secret);
    account.mfaEnrollmentExpiresAt = new Date(Date.now() + ENROLLMENT_WINDOW_MS);
    await account.save();

    return {
        secret,
        otpauthUrl: createOtpAuthUri({ secret, accountName }),
        expiresAt: account.mfaEnrollmentExpiresAt,
    };
};

const completeEnrollment = async (account, code) => {
    if (
        account.mfaEnabled
        || !account.mfaSecretEncrypted
        || !account.mfaEnrollmentExpiresAt
        || account.mfaEnrollmentExpiresAt.getTime() <= Date.now()
    ) {
        throw unauthorized();
    }

    const secret = decryptMfaSecret(account.mfaSecretEncrypted);
    const counter = verifyTotp(secret, code);
    if (counter === null) {
        throw unauthorized();
    }

    const recoveryCodes = generateRecoveryCodes();
    account.mfaEnabled = true;
    account.mfaRecoveryCodeHashes = recoveryCodes.map(hashRecoveryCode);
    account.lastMfaCounter = counter;
    account.mfaSecretEncrypted = encryptMfaSecret(secret);
    account.mfaEnrollmentExpiresAt = null;
    await account.save();

    return recoveryCodes;
};

const consumeLoginCode = async ({ Model, filter, account, code }) => {
    const value = String(code || "").trim();

    if (/^\d{6}$/.test(value)) {
        if (!account.mfaEnabled || !account.mfaSecretEncrypted) {
            throw unauthorized();
        }

        const secret = decryptMfaSecret(account.mfaSecretEncrypted);
        const counter = verifyTotp(secret, value, {
            lastCounter: account.lastMfaCounter ?? -1,
        });
        if (counter === null) {
            throw unauthorized();
        }

        const result = await Model.updateOne(
            {
                ...filter,
                mfaEnabled: true,
                $or: [
                    { lastMfaCounter: { $lt: counter } },
                    { lastMfaCounter: { $exists: false } },
                ],
            },
            { $set: { lastMfaCounter: counter } }
        );
        if (result.modifiedCount !== 1) {
            throw unauthorized();
        }
        return;
    }

    if (!account.mfaEnabled || value.length < 20) {
        throw unauthorized();
    }

    const result = await Model.updateOne(
        {
            ...filter,
            mfaEnabled: true,
            mfaRecoveryCodeHashes: hashRecoveryCode(value),
        },
        { $pull: { mfaRecoveryCodeHashes: hashRecoveryCode(value) } }
    );
    if (result.modifiedCount !== 1) {
        throw unauthorized();
    }
};

const startTenantMfaEnrollment = async ({ tenantConnection, tenantId, userId }) => {
    const user = await findTenantUser(tenantConnection, tenantId, userId);
    requireTenantOwner(user);
    return beginEnrollment(user, user.email);
};

const completeTenantMfaEnrollment = async ({ tenantConnection, tenantId, userId, code }) => {
    const user = await findTenantUser(tenantConnection, tenantId, userId);
    requireTenantOwner(user);
    const recoveryCodes = await completeEnrollment(user, code);
    const session = await issueUserSession({ user, tenantConnection, tenantId });
    return { ...session, recoveryCodes };
};

const verifyTenantMfaLogin = async ({ tenantConnection, tenantId, userId, code }) => {
    const User = getTenantModel(tenantConnection, "User", userSchema);
    const user = await User.findOne({ _id: userId, tenantId }).select(SECRET_FIELDS);
    requireTenantOwner(user);
    await consumeLoginCode({
        Model: User,
        filter: { _id: userId, tenantId },
        account: user,
        code,
    });
    return issueUserSession({ user, tenantConnection, tenantId });
};

const startAdminMfaEnrollment = async ({ adminId }) => {
    const admin = await findAdmin(adminId);
    requireAdmin(admin);
    return beginEnrollment(admin, admin.email);
};

const completeAdminMfaEnrollment = async ({ adminId, code }) => {
    const admin = await findAdmin(adminId);
    requireAdmin(admin);
    const recoveryCodes = await completeEnrollment(admin, code);
    const session = await issueAdminSession(admin);
    return { ...session, recoveryCodes };
};

const verifyAdminMfaLogin = async ({ adminId, code }) => {
    const admin = await findAdmin(adminId);
    requireAdmin(admin);
    await consumeLoginCode({
        Model: Admin,
        filter: { _id: adminId },
        account: admin,
        code,
    });
    return issueAdminSession(admin);
};

export {
    completeAdminMfaEnrollment,
    completeTenantMfaEnrollment,
    startAdminMfaEnrollment,
    startTenantMfaEnrollment,
    verifyAdminMfaLogin,
    verifyTenantMfaLogin,
};
