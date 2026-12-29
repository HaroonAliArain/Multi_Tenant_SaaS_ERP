import bcrypt from "bcryptjs";

import { userSchema } from "../../users/models/userModel.js";
import { employeeSchema } from "../../employees/models/employeeModel.js";
import { refreshSessionSchema } from "../models/refreshSessionModel.js";
import Tenant from "../../tenant/models/tenantModel.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";

import AppError from "../../../core/errors/appError.js";
import ERROR_CODES from "../../../core/errors/errorCodes.js";

import { generateAccessToken, generateRefreshToken } from "../../../core/utils/jwt.js";
import hashToken from "../../../core/utils/tokenHash.js";

const createMfaChallenge = (user, tenantId, stage) => ({
    [stage === "setup" ? "mfaSetupRequired" : "mfaRequired"]: true,
    challengeToken: generateAccessToken({
        userId: user._id.toString(),
        tenantId,
        role: user.role,
        accountType: "user",
        mfaStage: stage,
    }),
});

const issueUserSession = async ({ user, tenantConnection, tenantId }) => {
    user.lastLogin = new Date();
    await user.save();

    let profilePhoto = user.profilePhoto || "";
    if (!profilePhoto && user._id) {
        try {
            const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);
            const employee = await Employee.findOne({
                tenantId,
                userId: user._id,
            }).lean();
            if (employee?.profilePhoto) {
                profilePhoto = employee.profilePhoto;
            }
        } catch {
            // Preserve the existing optional profile-photo fallback.
        }
    }

    const tokenPayload = {
        userId: user._id.toString(),
        tenantId,
        role: user.role,
        accountType: "user",
        mfaVerified: user.role === "company_owner",
    };
    const accessToken = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);
    const tokenHash = hashToken(refreshToken);

    const RefreshSession = getTenantModel(tenantConnection, "RefreshSession", refreshSessionSchema);
    await RefreshSession.create({
        userId: user._id,
        tenantId,
        tokenHash,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    let plan = "free";
    try {
        const tenant = await Tenant.findOne({ tenantId }).select("plan companyName").lean();
        if (tenant?.plan) plan = String(tenant.plan).toLowerCase().split("-")[0];
    } catch {
        // Keep free fallback if platform tenant lookup fails.
    }

    return {
        user: {
            id: user._id,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            role: user.role,
            tenantId,
            plan,
            profilePhoto,
            isActive: user.isActive,
            status: user.status,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt,
        },
        accessToken,
        refreshToken,
    };
};

const loginUser = async ({
    tenantConnection, tenantId, email, password,
}) => {
    const User = getTenantModel(tenantConnection, "User", userSchema);
    const RefreshSession = getTenantModel(tenantConnection, "RefreshSession", refreshSessionSchema);

    const normalizedEmail = (email || "").toLowerCase().trim();

    // 1. Look up user by normalized email in the isolated tenant database
    let user = await User.findOne({ email: normalizedEmail }).select("+passwordHash +password");

    // 2. Case-insensitive fallback
    if (!user) {
        const escaped = normalizedEmail.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        user = await User.findOne({
            email: { $regex: new RegExp(`^${escaped}$`, "i") },
        }).select("+passwordHash +password");
    }

    if (!user) {
        throw new AppError(
            "Invalid email or password",
            401,
            ERROR_CODES.UNAUTHORIZED
        );
    }

    if (user.isActive === false || user.status === "suspended") {
        throw new AppError(
            "Your account is inactive",
            403,
            ERROR_CODES.FORBIDDEN
        );
    }

    const hashToCompare = user.passwordHash || user.password;
    if (!hashToCompare) {
        throw new AppError(
            "Invalid account credentials configuration",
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

    const resolvedTenantId = user.tenantId || tenantId;

    if (user.role === "company_owner") {
        return createMfaChallenge(
            user,
            resolvedTenantId,
            user.mfaEnabled ? "verify" : "setup"
        );
    }

    return issueUserSession({
        user,
        tenantConnection,
        tenantId: resolvedTenantId,
    });
};

export { issueUserSession };
export default loginUser;
