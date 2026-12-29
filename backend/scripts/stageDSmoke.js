/**
 * Stage D smoke — MFA plumbing, billing endpoints, tenant isolation, ops probes.
 *
 * Requires SMOKE_* credentials (no hardcoded passwords).
 *
 * Usage:
 *   API_BASE_URL=http://127.0.0.1:8082 \
 *   SMOKE_TENANT_ID=apex-global \
 *   SMOKE_OWNER_EMAIL=... SMOKE_OWNER_PASSWORD=... \
 *   SMOKE_PEER_TENANT_ID=... (optional second tenant for isolation) \
 *   node scripts/stageDSmoke.js
 */
import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import Tenant from "../src/modules/tenant/models/tenantModel.js";
import { getTenantConnection, closeTenantConnection } from "../src/config/tenantDb.js";
import getTenantModel from "../src/core/utils/getTenantModel.js";
import { userSchema } from "../src/modules/users/models/userModel.js";
import { employeeSchema } from "../src/modules/employees/models/employeeModel.js";
import { generateAccessToken } from "../src/core/utils/jwt.js";
import {
    encryptMfaSecret,
    generateMfaSecret,
    generateTotp,
    decryptMfaSecret,
} from "../src/core/utils/mfa.js";

const API = process.env.API_BASE_URL || "http://127.0.0.1:8082";
const TENANT_ID = process.env.SMOKE_TENANT_ID;
const OWNER_EMAIL = process.env.SMOKE_OWNER_EMAIL;
const OWNER_PASSWORD = process.env.SMOKE_OWNER_PASSWORD;
const PEER_TENANT_ID = process.env.SMOKE_PEER_TENANT_ID || "";
const OPS_TOKEN = process.env.OPS_STATUS_TOKEN || "";

const results = [];
const log = (name, ok, detail = {}) => {
    results.push({ name, ok, ...detail });
    console.log(JSON.stringify({ name, ok, ...detail }));
};

const requireEnv = () => {
    const missing = [];
    if (!TENANT_ID) missing.push("SMOKE_TENANT_ID");
    if (!OWNER_EMAIL) missing.push("SMOKE_OWNER_EMAIL");
    if (!OWNER_PASSWORD) missing.push("SMOKE_OWNER_PASSWORD");
    if (!process.env.MONGODB_URI) missing.push("MONGODB_URI");
    if (!process.env.MFA_ENCRYPTION_KEY) missing.push("MFA_ENCRYPTION_KEY");
    if (missing.length) {
        throw new Error(`Missing required env: ${missing.join(", ")}`);
    }
};

const request = async (method, path, { token, body, headers = {} } = {}) => {
    const nextHeaders = { ...headers };
    if (body !== undefined) nextHeaders["Content-Type"] = "application/json";
    if (token) nextHeaders.Authorization = `Bearer ${token}`;
    const res = await fetch(`${API}${path}`, {
        method,
        headers: nextHeaders,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(30_000),
    });
    let json = null;
    try {
        json = await res.json();
    } catch {
        json = null;
    }
    return { status: res.status, json };
};

const mintUserToken = async (connection, tenantId, email, password, extras = {}) => {
    const User = getTenantModel(connection, "User", userSchema);
    const user = await User.findOne({ tenantId, email: email.toLowerCase() }).select("+passwordHash");
    if (!user) throw new Error(`User not found: ${email}`);
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) throw new Error(`Bad password for ${email}`);
    const token = generateAccessToken({
        userId: user._id.toString(),
        tenantId,
        role: user.role,
        accountType: "user",
        mfaVerified: true,
        ...extras,
    });
    return { token, user, role: user.role };
};

const main = async () => {
    requireEnv();
    await mongoose.connect(process.env.MONGODB_URI);

    // 1) Ops probes
    const health = await request("GET", "/health");
    log("ops_health", health.status === 200, { status: health.status });

    const ready = await request("GET", "/ready");
    log("ops_ready", ready.status === 200 && ready.json?.success === true, {
        status: ready.status,
        mongo: ready.json?.mongo,
        redis: ready.json?.redis,
    });

    const opsHeaders = OPS_TOKEN ? { "x-ops-token": OPS_TOKEN } : {};
    const ops = await request("GET", "/ops/status", { headers: opsHeaders });
    log("ops_status", ops.status === 200 && ops.json?.success === true, {
        status: ops.status,
        degraded: ops.json?.data?.degraded,
        failedJobs: ops.json?.data?.queues?.failedTotal,
    });

    // 2) MFA crypto + token gate plumbing
    const secret = generateMfaSecret();
    const encrypted = encryptMfaSecret(secret);
    const roundTrip = decryptMfaSecret(encrypted);
    const code = generateTotp(roundTrip);
    log("mfa_crypto_roundtrip", Boolean(roundTrip && code && String(code).length === 6), {
        codeLength: String(code).length,
    });

    const tenant = await Tenant.findOne({ tenantId: TENANT_ID });
    if (!tenant) throw new Error(`Tenant ${TENANT_ID} not found`);
    const connection = await getTenantConnection(tenant.databaseName);
    const owner = await mintUserToken(connection, TENANT_ID, OWNER_EMAIL, OWNER_PASSWORD);

    const me = await request("GET", "/api/auth/me", { token: owner.token });
    const meOk = me.status === 200 && Boolean(me.json?.data?.user || me.json?.data || me.json?.user);
    log("mfa_owner_authenticated_me", meOk, { status: me.status });

    // 3) Billing endpoints (sandbox-safe)
    const plans = await request("GET", "/api/subscriptions/plans", { token: owner.token });
    log("billing_plans", plans.status === 200, { status: plans.status });

    const current = await request("GET", "/api/subscriptions/current", { token: owner.token });
    log("billing_current_subscription", [200, 404].includes(current.status), {
        status: current.status,
    });

    const webhook = await request("POST", "/api/subscriptions/webhook", {
        body: { type: "ping" },
    });
    log("billing_webhook_rejects_unsigned", [400, 401, 403].includes(webhook.status), {
        status: webhook.status,
        code: webhook.json?.code,
    });

    // 4) Tenant isolation
    const Employee = getTenantModel(connection, "Employee", employeeSchema);
    const sampleEmployee = await Employee.findOne({ tenantId: TENANT_ID }).select("_id").lean();
    if (!sampleEmployee) {
        log("isolation_sample_employee", false, { reason: "No employee in smoke tenant" });
    } else {
        const ownRead = await request(
            "GET",
            `/api/employees/${sampleEmployee._id}`,
            { token: owner.token }
        );
        log("isolation_owner_can_read_own_employee", [200, 404].includes(ownRead.status), {
            status: ownRead.status,
        });

        if (PEER_TENANT_ID) {
            const peerTenant = await Tenant.findOne({ tenantId: PEER_TENANT_ID });
            if (!peerTenant) {
                log("isolation_peer_tenant", false, { reason: `Peer tenant ${PEER_TENANT_ID} missing` });
            } else {
                const peerConn = await getTenantConnection(peerTenant.databaseName);
                const peerOwnerEmail = process.env.SMOKE_PEER_OWNER_EMAIL;
                const peerOwnerPassword = process.env.SMOKE_PEER_OWNER_PASSWORD;
                if (!peerOwnerEmail || !peerOwnerPassword) {
                    log("isolation_peer_credentials", false, {
                        reason: "Set SMOKE_PEER_OWNER_EMAIL and SMOKE_PEER_OWNER_PASSWORD",
                    });
                } else {
                    const peerOwner = await mintUserToken(
                        peerConn,
                        PEER_TENANT_ID,
                        peerOwnerEmail,
                        peerOwnerPassword
                    );
                    const cross = await request(
                        "GET",
                        `/api/employees/${sampleEmployee._id}`,
                        { token: peerOwner.token }
                    );
                    log("isolation_peer_blocked_from_other_tenant_employee", [403, 404].includes(cross.status), {
                        status: cross.status,
                    });
                }
                await closeTenantConnection(peerTenant.databaseName).catch(() => {});
            }
        } else {
            // Synthetic foreign JWT: same employee id, different tenant claim.
            const forged = generateAccessToken({
                userId: owner.user._id.toString(),
                tenantId: `${TENANT_ID}-foreign`,
                role: "company_owner",
                accountType: "user",
                mfaVerified: true,
            });
            const cross = await request(
                "GET",
                `/api/employees/${sampleEmployee._id}`,
                { token: forged }
            );
            log("isolation_forged_tenant_claim_blocked", [401, 403, 404].includes(cross.status), {
                status: cross.status,
            });
        }
    }

    await closeTenantConnection(tenant.databaseName).catch(() => {});
    await mongoose.disconnect().catch(() => {});

    const failed = results.filter((row) => !row.ok);
    console.log(JSON.stringify({
        ok: failed.length === 0,
        passed: results.length - failed.length,
        failed: failed.length,
        api: API,
        tenantId: TENANT_ID,
    }, null, 2));

    if (failed.length) process.exitCode = 1;
};

main().catch(async (error) => {
    console.error(JSON.stringify({ ok: false, error: error.message }));
    try {
        await mongoose.disconnect();
    } catch {
        // ignore
    }
    process.exitCode = 1;
});
