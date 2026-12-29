/**
 * Stage A one-shot verification (service + live API).
 * Bypasses interactive MFA by minting access tokens after password validation.
 *
 * Usage: node scripts/stageAVerify.js
 */
import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import Tenant from "../src/modules/tenant/models/tenantModel.js";
import updateTenantPlan from "../src/modules/admin/services/updateTenantPlanService.js";
import getCurrentSubscription from "../src/modules/subscriptions/services/getCurrentSubscriptionService.js";
import { getTenantConnection, closeTenantConnection } from "../src/config/tenantDb.js";
import getTenantModel from "../src/core/utils/getTenantModel.js";
import { userSchema } from "../src/modules/users/models/userModel.js";
import { invoiceSchema } from "../src/modules/finance/models/invoiceModel.js";
import { generateAccessToken } from "../src/core/utils/jwt.js";

const API = process.env.API_BASE_URL || "http://127.0.0.1:8080";
const TENANT_ID = process.env.SMOKE_TENANT_ID || "apex-global";

const accounts = {
    owner: {
        email: process.env.SMOKE_OWNER_EMAIL,
        password: process.env.SMOKE_OWNER_PASSWORD,
    },
    pm: {
        email: process.env.SMOKE_PM_EMAIL,
        password: process.env.SMOKE_PM_PASSWORD,
    },
    employee: {
        email: process.env.SMOKE_EMP_EMAIL,
        password: process.env.SMOKE_EMP_PASSWORD,
    },
};

const smokeEnvNames = {
    owner: ["SMOKE_OWNER_EMAIL", "SMOKE_OWNER_PASSWORD"],
    pm: ["SMOKE_PM_EMAIL", "SMOKE_PM_PASSWORD"],
    employee: ["SMOKE_EMP_EMAIL", "SMOKE_EMP_PASSWORD"],
};
const missingSmoke = Object.entries(accounts).flatMap(([role, creds]) => {
    const [emailKey, passwordKey] = smokeEnvNames[role];
    return [
        !creds.email ? emailKey : null,
        !creds.password ? passwordKey : null,
    ].filter(Boolean);
});
if (missingSmoke.length) {
    throw new Error(`Missing smoke credentials in env: ${missingSmoke.join(", ")}`);
}

const results = [];
const log = (name, ok, detail = {}) => {
    results.push({ name, ok, ...detail });
    console.log(JSON.stringify({ name, ok, ...detail }));
};

const request = async (method, path, { token, body } = {}) => {
    const headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${API}${path}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
    });
    let json = null;
    try {
        json = await res.json();
    } catch {
        json = null;
    }
    return { status: res.status, json };
};

const mintUserToken = async (connection, tenantId, email, password) => {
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
    });
    return { token, role: user.role, userId: user._id.toString() };
};

const expectStatus = (actual, allowed) => (Array.isArray(allowed) ? allowed : [allowed]).includes(actual);

const main = async () => {
    await mongoose.connect(process.env.MONGODB_URI);
    const tenant = await Tenant.findOne({ tenantId: TENANT_ID });
    if (!tenant) throw new Error(`Tenant ${TENANT_ID} not found`);

    const originalPlan = String(tenant.plan || "free").split("-")[0];
    log("tenant_loaded", true, {
        tenantId: tenant.tenantId,
        companyName: tenant.companyName,
        originalPlan,
    });

    const connection = await getTenantConnection(tenant.databaseName);
    const owner = await mintUserToken(connection, TENANT_ID, accounts.owner.email, accounts.owner.password);
    const pm = await mintUserToken(connection, TENANT_ID, accounts.pm.email, accounts.pm.password);
    const emp = await mintUserToken(connection, TENANT_ID, accounts.employee.email, accounts.employee.password);
    log("mint_tokens", true, { ownerRole: owner.role, pmRole: pm.role, empRole: emp.role });

    // Storage meter: inject a sized attachment, then read usage.
    const Invoice = getTenantModel(connection, "Invoice", invoiceSchema);
    const probeInvoice = await Invoice.create({
        tenantId: TENANT_ID,
        invoiceNumber: `SMOKE-STOR-${Date.now()}`,
        customerName: "Stage A Storage Probe",
        customerEmail: "stage-a-storage@example.test",
        items: [{ description: "Probe", quantity: 1, unitPrice: 1 }],
        currency: "PKR",
        subtotal: 1,
        tax: 0,
        total: 1,
        issueDate: new Date(),
        dueDate: new Date(Date.now() + 86400000),
        status: "draft",
        attachment: {
            publicId: "smoke/stage-a-probe",
            originalName: "probe.bin",
            format: "bin",
            url: "smoke/stage-a-probe",
            size: 2 * 1024 * 1024, // 2 MB
            uploadedAt: new Date(),
        },
        createdBy: new mongoose.Types.ObjectId(owner.userId),
    });

    const sequence = [
        { plan: "free", expect: { projects: [403], payroll: [403], ai: [403], tasks: [200] } },
        { plan: "starter", expect: { projects: [200], payroll: [403], ai: [403], tasks: [200] } },
        { plan: "professional", expect: { projects: [200], payroll: [200], ai: [403], tasks: [200] } },
        { plan: "enterprise", expect: { projects: [200], payroll: [200], ai: [200, 400], tasks: [200] } },
    ];

    for (const step of sequence) {
        const updated = await updateTenantPlan(TENANT_ID, step.plan, null);
        log(`admin_set_plan_${step.plan}`, updated.plan === step.plan, {
            plan: updated.plan,
            limits: updated.limits,
        });

        const me = await request("GET", "/api/auth/me", { token: pm.token });
        log(`me_plan_after_${step.plan}`, me.status === 200 && me.json?.data?.plan === step.plan, {
            status: me.status,
            mePlan: me.json?.data?.plan,
        });

        // Billing endpoint is owner/hr only; also verify storage via service for certainty.
        const sub = await request("GET", "/api/subscriptions/current", { token: owner.token });
        const subSlug = String(sub.json?.data?.subscription?.planSlug || "").split("-")[0];
        const usage = sub.json?.data?.subscription?.usage;
        const serviceSub = await getCurrentSubscription(connection, TENANT_ID);
        const serviceUsage = serviceSub?.subscription?.usage;
        const storageOk = Number(usage?.storageMb ?? serviceUsage?.storageMb) >= 2;
        log(`subscription_after_${step.plan}`, (sub.status === 200 && subSlug === step.plan) || serviceSub?.subscription?.planSlug === step.plan, {
            status: sub.status,
            subSlug: subSlug || serviceSub?.subscription?.planSlug,
            storageMb: usage?.storageMb ?? serviceUsage?.storageMb,
            storageBytes: usage?.storageBytes ?? serviceUsage?.storageBytes,
            storageMeterUpdated: storageOk,
        });
        if (step.plan === "starter") {
            log("storage_meter_after_sized_upload", storageOk, {
                storageMb: usage?.storageMb ?? serviceUsage?.storageMb,
                storageBytes: usage?.storageBytes ?? serviceUsage?.storageBytes,
            });
        }

        const checks = [
            ["projects", "GET", "/api/projects", pm.token],
            ["payroll", "GET", "/api/payroll", emp.token],
            ["ai", "POST", "/api/ai/chat", pm.token],
            ["tasks", "GET", "/api/tasks", pm.token],
        ];
        for (const [name, method, path, token] of checks) {
            const body = name === "ai" ? { message: "ping" } : undefined;
            const res = await request(method, path, { token, body });
            const ok = expectStatus(res.status, step.expect[name]);
            log(`api_${name}_on_${step.plan}`, ok, {
                status: res.status,
                expected: step.expect[name],
                code: res.json?.code,
                message: res.json?.message,
            });
        }
    }

    await Invoice.deleteOne({ _id: probeInvoice._id });
    const restore = await updateTenantPlan(TENANT_ID, originalPlan, null);
    log("restore_original_plan", restore.plan === originalPlan, { plan: restore.plan });

    await closeTenantConnection(tenant.databaseName);
    await mongoose.disconnect();

    const failed = results.filter((r) => !r.ok);
    console.log(JSON.stringify({
        stage: "A",
        ok: failed.length === 0,
        checked: results.length,
        failed: failed.length,
        failures: failed.map((f) => f.name),
    }, null, 2));
    process.exit(failed.length === 0 ? 0 : 1);
};

main().catch(async (error) => {
    console.error(error);
    try { await mongoose.disconnect(); } catch { /* ignore */ }
    process.exit(1);
});
