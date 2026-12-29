import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import test from "node:test";

process.env.MONGODB_URI ||= "mongodb://127.0.0.1/erp_mfa_unit_test";
process.env.JWT_ACCESS_SECRET ||= "mfa-test-access-secret-at-least-32-characters";
process.env.JWT_REFRESH_SECRET ||= "mfa-test-refresh-secret-at-least-32-characters";
process.env.MFA_ENCRYPTION_KEY ||= "ab".repeat(32);

const {
    decryptMfaSecret,
    encryptMfaSecret,
    generateMfaSecret,
    generateTotp,
    hashRecoveryCode,
    verifyTotp,
} = await import("../../src/core/utils/mfa.js");
const { generateAccessToken } = await import("../../src/core/utils/jwt.js");
const { default: authMiddleware } = await import("../../src/core/middleware/authMiddleware.js");
const { default: mfaTokenMiddleware } = await import("../../src/core/middleware/mfaTokenMiddleware.js");
const { default: loginUser } = await import("../../src/modules/auth/services/loginService.js");
const { default: adminLogin } = await import("../../src/modules/admin/services/adminLoginService.js");
const {
    completeTenantMfaEnrollment,
    startTenantMfaEnrollment,
    verifyTenantMfaLogin,
} = await import("../../src/modules/auth/services/mfaService.js");
const Admin = (await import("../../src/modules/admin/models/adminModel.js")).default;

const invoke = (middleware, req) => new Promise((resolve, reject) => {
    middleware(req, {}, (error) => {
        if (error) reject(error);
        else resolve();
    });
});

test("MFA secrets encrypt at rest and decrypt for authenticator verification", () => {
    const secret = generateMfaSecret();
    const encrypted = encryptMfaSecret(secret);

    assert.notEqual(encrypted, secret);
    assert.equal(encrypted.includes(secret), false);
    assert.equal(decryptMfaSecret(encrypted), secret);
});

test("TOTP accepts the current time step once and rejects invalid or replayed codes", () => {
    const secret = generateMfaSecret();
    const now = Date.now();
    const counter = Math.floor(now / 1000 / 30);
    const code = generateTotp(secret, counter);

    assert.equal(verifyTotp(secret, code, { now, lastCounter: counter - 1 }), counter);
    assert.equal(verifyTotp(secret, code, { now, lastCounter: counter }), null);
    assert.equal(verifyTotp(secret, "not-a-code", { now }), null);
});

test("TOTP generation matches the RFC 4226 SHA-1 test vector", async () => {
    const { generateTotp: generateCode } = await import("../../src/core/utils/totp.js");
    assert.equal(generateCode("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ", 1), "287082");
});

test("MFA challenge tokens cannot access normal protected routes", async () => {
    const challengeToken = generateAccessToken({
        userId: "owner-1",
        tenantId: "tenant-1",
        role: "company_owner",
        accountType: "user",
        mfaStage: "setup",
    });
    const request = {
        headers: { authorization: `Bearer ${challengeToken}` },
    };

    await assert.rejects(
        invoke(authMiddleware, request),
        (error) => error.statusCode === 401
    );

    await invoke(mfaTokenMiddleware("setup", "user"), request);
    assert.equal(request.mfa.userId, "owner-1");

    await assert.rejects(
        invoke(mfaTokenMiddleware("verify", "user"), request),
        (error) => error.statusCode === 401
    );
});

test("company owner password login yields setup or verification challenges, never access tokens", async () => {
    const passwordHash = await bcrypt.hash("valid-password", 4);
    for (const mfaEnabled of [false, true]) {
        const owner = {
            _id: "507f1f77bcf86cd799439011",
            tenantId: "tenant-mfa",
            firstName: "Owner",
            lastName: "Test",
            email: "owner@example.test",
            passwordHash,
            role: "company_owner",
            mfaEnabled,
            isActive: true,
        };
        const tenantConnection = {
            models: {
                User: {
                    findOne: () => ({ select: async () => owner }),
                },
                RefreshSession: {
                    create: async () => undefined,
                },
            },
        };

        const result = await loginUser({
            tenantConnection,
            tenantId: "tenant-mfa",
            email: owner.email,
            password: "valid-password",
        });

        assert.equal(Boolean(result.mfaSetupRequired), !mfaEnabled);
        assert.equal(Boolean(result.mfaRequired), mfaEnabled);
        assert.ok(result.challengeToken);
        assert.equal(result.accessToken, undefined);
        assert.equal(result.refreshToken, undefined);
    }
});

test("tenant owner enrollment enables TOTP and recovery codes are single use", async () => {
    const account = {
        _id: "507f1f77bcf86cd799439022",
        tenantId: "tenant-mfa",
        firstName: "Owner",
        lastName: "Test",
        email: "owner@example.test",
        role: "company_owner",
        isActive: true,
        mfaEnabled: false,
        lastMfaCounter: -1,
        profilePhoto: "avatar.png",
        save: async () => account,
    };
    const refreshSessions = [];
    const tenantConnection = {
        models: {
            User: {
                findOne: () => ({ select: async () => account }),
                updateOne: async (filter, update) => {
                    if (filter.mfaRecoveryCodeHashes) {
                        const index = account.mfaRecoveryCodeHashes.indexOf(filter.mfaRecoveryCodeHashes);
                        if (index < 0) return { modifiedCount: 0 };
                        account.mfaRecoveryCodeHashes.splice(index, 1);
                        return { modifiedCount: 1 };
                    }

                    const counter = update.$set.lastMfaCounter;
                    if (!(account.lastMfaCounter < counter)) return { modifiedCount: 0 };
                    account.lastMfaCounter = counter;
                    return { modifiedCount: 1 };
                },
            },
            RefreshSession: {
                create: async (session) => refreshSessions.push(session),
            },
        },
    };

    const enrollment = await startTenantMfaEnrollment({
        tenantConnection,
        tenantId: account.tenantId,
        userId: account._id,
    });
    assert.match(enrollment.otpauthUrl, /^otpauth:\/\/totp\//);
    assert.notEqual(account.mfaSecretEncrypted, enrollment.secret);

    const counter = Math.floor(Date.now() / 1000 / 30);
    const setupCode = generateTotp(enrollment.secret, counter);
    const completed = await completeTenantMfaEnrollment({
        tenantConnection,
        tenantId: account.tenantId,
        userId: account._id,
        code: setupCode,
    });

    assert.equal(account.mfaEnabled, true);
    assert.equal(completed.recoveryCodes.length, 10);
    assert.equal(account.mfaRecoveryCodeHashes.includes(completed.recoveryCodes[0]), false);
    assert.equal(refreshSessions.length, 1);
    assert.ok(completed.accessToken);

    await assert.rejects(
        verifyTenantMfaLogin({
            tenantConnection,
            tenantId: account.tenantId,
            userId: account._id,
            code: setupCode,
        }),
        (error) => error.statusCode === 401
    );

    const recoveryCode = completed.recoveryCodes[0];
    assert.ok(account.mfaRecoveryCodeHashes.includes(hashRecoveryCode(recoveryCode)));
    await verifyTenantMfaLogin({
        tenantConnection,
        tenantId: account.tenantId,
        userId: account._id,
        code: recoveryCode,
    });
    assert.equal(account.mfaRecoveryCodeHashes.includes(hashRecoveryCode(recoveryCode)), false);
    await assert.rejects(
        verifyTenantMfaLogin({
            tenantConnection,
            tenantId: account.tenantId,
            userId: account._id,
            code: recoveryCode,
        }),
        (error) => error.statusCode === 401
    );
});

test("platform admin password login always returns a restricted MFA challenge", async () => {
    const passwordHash = await bcrypt.hash("admin-password", 4);
    const admin = {
        _id: "507f1f77bcf86cd799439033",
        email: "admin@example.test",
        passwordHash,
        role: "super_admin",
        isActive: true,
    };
    const originalFindOne = Admin.findOne;
    Admin.findOne = () => ({ select: async () => admin });

    try {
        const result = await adminLogin({
            email: admin.email,
            password: "admin-password",
        });
        assert.equal(result.mfaSetupRequired, true);
        assert.ok(result.challengeToken);
        assert.equal(result.accessToken, undefined);
    } finally {
        Admin.findOne = originalFindOne;
    }
});
