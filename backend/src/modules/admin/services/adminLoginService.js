import bcrypt from "bcryptjs";

import Admin from "../models/adminModel.js";
import { adminRefreshSessionSchema } from "../models/adminRefreshSessionModel.js";

import AppError from "../../../core/errors/appError.js";
import ERROR_CODES from "../../../core/errors/errorCodes.js";

import { generateAccessToken, generateRefreshToken } from "../../../core/utils/jwt.js";
import hashToken from "../../../core/utils/tokenHash.js";

const AdminRefreshSession = Admin.db.models.AdminRefreshSession || Admin.db.model("AdminRefreshSession", adminRefreshSessionSchema);

const createMfaChallenge = (admin, stage) => ({
    [stage === "setup" ? "mfaSetupRequired" : "mfaRequired"]: true,
    challengeToken: generateAccessToken({
        userId: admin._id.toString(),
        role: admin.role,
        accountType: "admin",
        mfaStage: stage,
    }),
});

const issueAdminSession = async (admin) => {
    admin.lastLogin = new Date();
    await admin.save();

    const tokenPayload = {
        userId: admin._id.toString(),
        role: admin.role,
        accountType: "admin",
        mfaVerified: true,
    };

    const accessToken = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);
    const tokenHash = hashToken(refreshToken);

    await AdminRefreshSession.create({
        adminId: admin._id,
        tokenHash,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    return {
        admin: {
            id: admin._id,
            firstName: admin.firstName,
            lastName: admin.lastName,
            email: admin.email,
            role: admin.role,
            isActive: admin.isActive,
            lastLogin: admin.lastLogin,
            createdAt: admin.createdAt,
            updatedAt: admin.updatedAt,
        },
        accessToken,
        refreshToken,
    };
};

const adminLogin = async ({ email, password }) => {
    const normalizedEmail = (email || "").toLowerCase().trim();
    let admin = await Admin.findOne({ email: normalizedEmail })
        .select("+passwordHash +password +mfaEnabled");

    // Fallback: check superadmins collection
    if (!admin && Admin.db) {
        const rawSuperAdmin = await Admin.db.collection("superadmins").findOne({ email: normalizedEmail });
        if (rawSuperAdmin) {
            const [firstName, ...rest] = (rawSuperAdmin.name || "Super Admin").split(" ");
            admin = await Admin.create({
                firstName: firstName || "Platform",
                lastName: rest.join(" ") || "Admin",
                email: normalizedEmail,
                passwordHash: rawSuperAdmin.passwordHash || rawSuperAdmin.password,
                role: "super_admin",
                isActive: true,
            });
        }
    }

    if (!admin) {
        throw new AppError(
            "Invalid email or password",
            401,
            ERROR_CODES.UNAUTHORIZED
        );
    }

    if (admin.isActive === false) {
        throw new AppError(
            "Admin account is inactive",
            403,
            ERROR_CODES.FORBIDDEN
        );
    }

    const hashToCompare = admin.passwordHash || admin.password;
    if (!hashToCompare) {
        throw new AppError(
            "Invalid email or password",
            401,
            ERROR_CODES.UNAUTHORIZED
        );
    }

    const isPasswordValid = await bcrypt.compare(password, hashToCompare);

    if (!isPasswordValid) {
        throw new AppError(
            "Invalid email or password",
            401,
            ERROR_CODES.UNAUTHORIZED
        );
    }

    return createMfaChallenge(admin, admin.mfaEnabled ? "verify" : "setup");
};

export { issueAdminSession };
export default adminLogin;
