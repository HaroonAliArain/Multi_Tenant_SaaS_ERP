import mongoose from "mongoose";

import Tenant from "../../tenant/models/tenantModel.js";
import AppError from "../../../core/errors/appError.js";
import ERROR_CODES from "../../../core/errors/errorCodes.js";
import { recordAdminAuditLog } from "./adminAuditLogService.js";
import { getTenantConnection } from "../../../config/tenantDb.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";
import { subscriptionSchema } from "../../subscriptions/models/subscriptionModel.js";
import { subscriptionPlanSchema } from "../../subscriptions/models/subscriptionPlanModel.js";

const SubscriptionPlan = mongoose.models.SubscriptionPlan
    || mongoose.model("SubscriptionPlan", subscriptionPlanSchema);

const baseSlug = (plan) => String(plan || "free").toLowerCase().trim().split("-")[0];

const resolvePlanDocument = async (planSlug) => {
    const slug = baseSlug(planSlug);
    // Prefer monthly plan row; fall back to any matching base slug.
    let plan = await SubscriptionPlan.findOne({ slug, isActive: true }).lean();
    if (!plan) {
        plan = await SubscriptionPlan.findOne({
            slug: new RegExp(`^${slug}(-yearly)?$`, "i"),
            isActive: true,
        }).lean();
    }
    return plan;
};

const syncTenantSubscription = async (tenant, planDoc) => {
    if (!tenant?.databaseName || !planDoc?._id) return null;

    const connection = await getTenantConnection(tenant.databaseName);
    const Subscription = getTenantModel(connection, "Subscription", subscriptionSchema);
    const now = new Date();

    let subscription = await Subscription.findOne({ tenantId: tenant.tenantId });
    if (!subscription) {
        subscription = await Subscription.create({
            tenantId: tenant.tenantId,
            planId: planDoc._id,
            status: "active",
            billingCycle: planDoc.billingCycle || "monthly",
            startDate: now,
            endDate: null,
            autoRenew: true,
            currentPeriodStart: now,
        });
    } else {
        subscription.planId = planDoc._id;
        subscription.billingCycle = planDoc.billingCycle || subscription.billingCycle || "monthly";
        subscription.status = "active";
        subscription.cancelledAt = null;
        subscription.endDate = null;
        subscription.autoRenew = true;
        subscription.currentPeriodStart = now;
        await subscription.save();
    }

    return subscription;
};

const updateTenantPlan = async (tenantId, plan, adminUser = null) => {
    const tenant = await Tenant.findOne({ tenantId });

    if (!tenant) {
        throw new AppError(
            "Tenant not found",
            404,
            ERROR_CODES.NOT_FOUND
        );
    }

    const planSlug = baseSlug(plan);
    const planDoc = await resolvePlanDocument(planSlug);
    if (!planDoc) {
        throw new AppError(
            `Subscription plan '${planSlug}' is not configured`,
            400,
            ERROR_CODES.VALIDATION_ERROR
        );
    }

    const previousPlan = tenant.plan;
    tenant.plan = planSlug;
    await tenant.save();

    // Keep tenant billing subscription in sync so company Billing page shows the same plan.
    await syncTenantSubscription(tenant, planDoc);

    if (adminUser) {
        await recordAdminAuditLog({
            adminId: adminUser.adminId || adminUser._id || adminUser.id,
            adminEmail: adminUser.email,
            action: "TENANT_PLAN_CHANGED",
            targetType: "tenant",
            targetId: tenantId,
            details: {
                previousPlan,
                newPlan: planSlug,
                planId: planDoc._id,
                limits: planDoc.limits || {},
            },
        });
    }

    return {
        tenantId: tenant.tenantId,
        companyName: tenant.companyName,
        slug: tenant.slug,
        databaseName: tenant.databaseName,
        status: tenant.status,
        plan: tenant.plan,
        planName: planDoc.name,
        limits: planDoc.limits || {},
        features: planDoc.features || [],
        updatedAt: tenant.updatedAt,
    };
};

export default updateTenantPlan;
