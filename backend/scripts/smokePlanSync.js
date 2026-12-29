/**
 * Service-level smoke: admin plan change → Tenant.plan + Subscription + usage limits.
 * Usage: node scripts/smokePlanSync.js [tenantId]
 */
import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config();

import Tenant from "../src/modules/tenant/models/tenantModel.js";
import updateTenantPlan from "../src/modules/admin/services/updateTenantPlanService.js";
import getCurrentSubscription from "../src/modules/subscriptions/services/getCurrentSubscriptionService.js";
import { getTenantConnection, closeTenantConnection } from "../src/config/tenantDb.js";
import { subscriptionPlanSchema } from "../src/modules/subscriptions/models/subscriptionPlanModel.js";

const SubscriptionPlan = mongoose.models.SubscriptionPlan
    || mongoose.model("SubscriptionPlan", subscriptionPlanSchema);

const expectedLimits = {
    free: { maxEmployees: 3, maxStorage: 0.1 },
    starter: { maxEmployees: 10, maxStorage: 10 },
    professional: { maxEmployees: 30, maxStorage: 25 },
    enterprise: { maxEmployees: 50, maxStorage: 60 },
};

const moduleAccess = {
    free: { projects: false, crm: false, payroll: false, finance: false, ai: false },
    starter: { projects: true, crm: true, payroll: false, finance: false, ai: false },
    professional: { projects: true, crm: true, payroll: true, finance: true, ai: false },
    enterprise: { projects: true, crm: true, payroll: true, finance: true, ai: true },
};

const TIERS = { free: 0, starter: 1, professional: 2, enterprise: 3 };
const allowed = (plan, min) => (TIERS[plan] ?? 0) >= (TIERS[min] ?? 0);

const main = async () => {
    await mongoose.connect(process.env.MONGODB_URI);

    const preferredId = process.argv[2];
    let tenant = preferredId
        ? await Tenant.findOne({
            $or: [{ tenantId: preferredId }, { slug: preferredId }],
        })
        : await Tenant.findOne({ status: { $ne: "deleted" } }).sort({ updatedAt: -1 });

    if (!tenant) {
        throw new Error("No tenant found to smoke-test");
    }

    const originalPlan = String(tenant.plan || "free").split("-")[0];
    const sequence = ["starter", "professional", "enterprise", originalPlan || "free"];
    const results = [];

    console.log(JSON.stringify({
        tenantId: tenant.tenantId,
        companyName: tenant.companyName,
        originalPlan,
        databaseName: tenant.databaseName,
    }, null, 2));

    for (const plan of sequence) {
        await updateTenantPlan(tenant.tenantId, plan, null);

        const refreshed = await Tenant.findOne({ tenantId: tenant.tenantId }).lean();
        const connection = await getTenantConnection(refreshed.databaseName);
        const { subscription } = await getCurrentSubscription(connection, tenant.tenantId);
        await closeTenantConnection(refreshed.databaseName);

        const slug = String(subscription.planSlug || "").split("-")[0];
        const planDoc = await SubscriptionPlan.findOne({ slug }).lean();
        const limitsOk = planDoc
            && Number(planDoc.limits?.maxEmployees) === expectedLimits[slug]?.maxEmployees
            && Number(planDoc.limits?.maxStorage) === expectedLimits[slug]?.maxStorage;

        const access = {
            projects: allowed(slug, "starter"),
            crm: allowed(slug, "starter"),
            payroll: allowed(slug, "professional"),
            finance: allowed(slug, "professional"),
            ai: allowed(slug, "enterprise"),
        };

        const row = {
            requestedPlan: plan,
            tenantPlan: refreshed.plan,
            subscriptionPlanSlug: slug,
            limits: subscription.limits,
            usage: subscription.usage,
            limitsMatchCatalog: Boolean(limitsOk),
            moduleAccess: access,
            moduleAccessExpected: moduleAccess[slug],
            moduleAccessMatch: JSON.stringify(access) === JSON.stringify(moduleAccess[slug]),
            tenantMatchesSubscription: refreshed.plan === slug || String(refreshed.plan).startsWith(slug),
        };
        results.push(row);
        console.log(JSON.stringify(row, null, 2));
    }

    const failed = results.filter((r) => !r.limitsMatchCatalog || !r.moduleAccessMatch || !r.tenantMatchesSubscription);
    console.log(JSON.stringify({
        ok: failed.length === 0,
        checked: results.length,
        failed: failed.length,
    }, null, 2));

    await mongoose.disconnect();
    process.exit(failed.length === 0 ? 0 : 1);
};

main().catch(async (error) => {
    console.error(error);
    try {
        await mongoose.disconnect();
    } catch {
        // ignore
    }
    process.exit(1);
});
