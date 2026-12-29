import mongoose from "mongoose";
import getTenantModel from "../../../core/utils/getTenantModel.js";
import { subscriptionSchema } from "../models/subscriptionModel.js";
import { subscriptionPlanSchema } from "../models/subscriptionPlanModel.js";
import { employeeSchema } from "../../employees/models/employeeModel.js";
import { userSchema } from "../../users/models/userModel.js";
import Tenant from "../../tenant/models/tenantModel.js";
import getTenantStorageUsageBytes, { bytesToMb } from "./tenantStorageUsageService.js";

const SubscriptionPlan = mongoose.models.SubscriptionPlan || mongoose.model("SubscriptionPlan", subscriptionPlanSchema);

const baseSlug = (value) => String(value || "free").toLowerCase().trim().split("-")[0];

const resolvePlanBySlug = async (slug) => {
    const normalized = baseSlug(slug);
    let plan = await SubscriptionPlan.findOne({ slug: normalized, isActive: true }).lean();
    if (!plan) {
        plan = await SubscriptionPlan.findOne({
            slug: new RegExp(`^${normalized}(-yearly)?$`, "i"),
            isActive: true,
        }).lean();
    }
    return plan;
};

const getCurrentSubscription = async (tenantConnection, tenantId) => {
    const Subscription = getTenantModel(tenantConnection, "Subscription", subscriptionSchema);
    const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);
    const User = getTenantModel(tenantConnection, "User", userSchema);

    const tenant = await Tenant.findOne({ tenantId }).select("plan status").lean();
    const desiredSlug = baseSlug(tenant?.plan || "free");

    let subscription = await Subscription.findOne({ tenantId });
    const now = new Date();

    // Period ended → downgrade to free (keep previous behavior).
    const periodCompleted = subscription && (
        (subscription.endDate && new Date(subscription.endDate) <= now)
        || (subscription.cancelAtPeriodEnd && subscription.currentPeriodEnd && new Date(subscription.currentPeriodEnd) <= now)
        || (!subscription.autoRenew && subscription.currentPeriodEnd && new Date(subscription.currentPeriodEnd) <= now)
    );

    if (periodCompleted && subscription.status !== "free_downgraded") {
        const freePlan = await SubscriptionPlan.findOne({ slug: "free" }).lean();
        if (freePlan && String(subscription.planId) !== String(freePlan._id)) {
            subscription.planId = freePlan._id;
            subscription.status = "active";
            subscription.autoRenew = false;
            subscription.cancelAtPeriodEnd = false;
            subscription.currentPeriodEnd = null;
            subscription.endDate = null;
            await subscription.save();

            await Tenant.findOneAndUpdate(
                { tenantId },
                { plan: "free", status: "active" }
            );
        }
    }

    let plan = null;
    if (subscription?.planId) {
        plan = await SubscriptionPlan.findById(subscription.planId).lean();
    }

    // Keep Billing subscription aligned with platform Tenant.plan (admin source of truth).
    const currentPlanSlug = baseSlug(plan?.slug || "");
    if (!subscription || (desiredSlug && currentPlanSlug !== desiredSlug)) {
        const desiredPlan = await resolvePlanBySlug(desiredSlug);
        if (desiredPlan) {
            if (!subscription) {
                subscription = await Subscription.create({
                    tenantId,
                    planId: desiredPlan._id,
                    status: "active",
                    billingCycle: desiredPlan.billingCycle || "monthly",
                    startDate: now,
                    endDate: null,
                    autoRenew: true,
                    currentPeriodStart: now,
                });
            } else {
                subscription.planId = desiredPlan._id;
                subscription.status = "active";
                subscription.billingCycle = desiredPlan.billingCycle || subscription.billingCycle || "monthly";
                await subscription.save();
            }
            plan = desiredPlan;
        }
    }

    if (!plan) {
        plan = await resolvePlanBySlug(desiredSlug || "free");
    }

    const [employeesCount, usersCount, storageBytes] = await Promise.all([
        Employee.countDocuments({ tenantId }).catch(() => 0),
        User.countDocuments({ tenantId }).catch(() => 0),
        getTenantStorageUsageBytes(tenantConnection, tenantId).catch(() => 0),
    ]);

    const limits = plan?.limits || { maxEmployees: 3, maxStorage: 0.1, maxProjects: 5 };
    const maxStorageGb = Number(limits.maxStorage) || 0;
    const maxStorageMb = Math.round(maxStorageGb * 1024);
    const storageMb = bytesToMb(storageBytes);

    const subObj = subscription?.toObject ? subscription.toObject() : (subscription || {});

    return {
        subscription: {
            ...subObj,
            plan,
            planName: plan?.name || "Free Tier",
            planSlug: baseSlug(plan?.slug || desiredSlug),
            limits: {
                ...limits,
                maxStorageGb,
                maxStorageMb,
            },
            usage: {
                employees: employeesCount,
                users: usersCount,
                storageMb,
                storageBytes,
            },
        },
    };
};

export default getCurrentSubscription;
