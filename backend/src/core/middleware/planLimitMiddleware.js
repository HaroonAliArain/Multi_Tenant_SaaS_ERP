import mongoose from "mongoose";

import AppError from "../errors/appError.js";
import getTenantModel from "../utils/getTenantModel.js";
import { subscriptionPlanSchema } from "../../modules/subscriptions/models/subscriptionPlanModel.js";
import { basePlanSlug } from "./planFeatureMiddleware.js";

const SubscriptionPlan = mongoose.models.SubscriptionPlan || mongoose.model("SubscriptionPlan", subscriptionPlanSchema);

const createPlanLimitMiddleware = ({
    resourceName, limitField, modelName, schema }, subscriptionPlanModel = SubscriptionPlan) => async (req, res, next) => {
    if (!req.tenant?.plan || !req.tenantConnection || !req.user?.tenantId) {
        throw new AppError(
            "Plan limit checks require a resolved tenant context",
            500,
            "TENANT_CONTEXT_INVALID"
        );
    }

    const planSlug = basePlanSlug(req.tenant.plan);
    let plan = await subscriptionPlanModel.findOne({
        slug: planSlug,
        isActive: true,
    }).select(`limits.${limitField}`).lean();

    if (!plan) {
        plan = await subscriptionPlanModel.findOne({
            slug: new RegExp(`^${planSlug}(-yearly)?$`, "i"),
            isActive: true,
        }).select(`limits.${limitField}`).lean();
    }

    if (!plan) {
        throw new AppError(
            `The active ${planSlug} subscription plan is not configured`,
            503,
            "SUBSCRIPTION_PLAN_UNAVAILABLE"
        );
    }

    const limit = plan.limits?.[limitField];
    if (limit === null || limit === undefined) {
        return next();
    }

    if (!Number.isSafeInteger(limit) || limit < 0) {
        throw new AppError(
            `The ${resourceName} limit is invalid in the subscription plan`,
            500,
            "SUBSCRIPTION_PLAN_LIMIT_INVALID"
        );
    }

    const Model = getTenantModel(req.tenantConnection, modelName, schema);
    const currentCount = await Model.countDocuments({
        tenantId: req.user.tenantId,
    });

    if (currentCount >= limit) {
        throw new AppError(
            `Your subscription plan allows up to ${limit} ${resourceName}`,
            403,
            "SUBSCRIPTION_LIMIT_REACHED",
            { resource: resourceName, limit, currentCount }
        );
    }

    return next();
};

export default createPlanLimitMiddleware;
