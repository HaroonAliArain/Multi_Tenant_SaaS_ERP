import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";

import { subscriptionSchema } from "../models/subscriptionModel.js";
import { subscriptionPlanSchema } from "../models/subscriptionPlanModel.js";

import Tenant from "../../tenant/models/tenantModel.js";

import AppError from "../../../core/errors/appError.js";
import ERROR_CODES from "../../../core/errors/errorCodes.js";

const SubscriptionPlan = mongoose.models.SubscriptionPlan || mongoose.model("SubscriptionPlan", subscriptionPlanSchema);

const updateSubscription = async ({
    tenantConnection, tenantId, planId, billingCycle
}) => {
    if (!mongoose.Types.ObjectId.isValid(planId)) {
        throw new AppError(
            "Invalid subscription plan ID",
            400,
            ERROR_CODES.VALIDATION_ERROR
        );
    }

    const plan = await SubscriptionPlan.findOne({ _id: planId, isActive: true })
        .lean();

    if (!plan) {
        throw new AppError(
            "Subscription plan not found",
            404,
            ERROR_CODES.NOT_FOUND
        );
    }

    const Subscription = getTenantModel(tenantConnection, "Subscription", subscriptionSchema);

    let subscription = await Subscription.findOne({ tenantId });

    const now = new Date();

    if (!subscription) {
        subscription = await Subscription.create({
            tenantId,
            planId: plan._id,
            status: "active",
            billingCycle,
            startDate: now,
            endDate: null,
            autoRenew: true,
        });
    } else {
        subscription.planId = plan._id;
        subscription.billingCycle = billingCycle;
        subscription.status = "active";
        subscription.startDate = now;
        subscription.endDate = null;
        subscription.cancelledAt = null;

        await subscription.save();
    }

    // Tenant.plan enum only allows base tiers (free|starter|professional|enterprise).
    // Yearly catalog slugs like "starter-yearly" must be normalized.
    const basePlanSlug = String(plan.slug || "free").toLowerCase().split("-")[0];

    await Tenant.findOneAndUpdate(
        { tenantId },
        { plan: basePlanSlug }
    );

    return { subscription, plan: { ...plan, baseSlug: basePlanSlug } };
};

export default updateSubscription;