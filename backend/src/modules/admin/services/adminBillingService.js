import mongoose from "mongoose";
import AppError from "../../../core/errors/appError.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";
import { getTenantConnection } from "../../../config/tenantDb.js";
import Tenant from "../../tenant/models/tenantModel.js";
import StripePayment from "../../subscriptions/models/stripePaymentModel.js";
import { subscriptionPlanSchema } from "../../subscriptions/models/subscriptionPlanModel.js";
import { subscriptionSchema } from "../../subscriptions/models/subscriptionModel.js";

const SubscriptionPlan = mongoose.models.SubscriptionPlan || mongoose.model("SubscriptionPlan", subscriptionPlanSchema);
const boundedPage = (page, limit) => {
    const p = Number(page || 1);
    const l = Number(limit || 20);
    if (!Number.isInteger(p) || p < 1 || !Number.isInteger(l) || l < 1 || l > 100) {
        throw new AppError("Page must be positive and limit must be between 1 and 100", 400, "VALIDATION_ERROR");
    }
    return { page: p, limit: l, skip: (p - 1) * l };
};
const paginationResult = (items, total, page, limit) => ({
    items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
});

const collectTenantSubscriptions = async ({
    status, tenantId, tenantModel = Tenant, tenantConnectionResolver = getTenantConnection,
}) => {
    const tenantFilter = {};
    if (tenantId !== undefined) {
        if (typeof tenantId !== "string" || !tenantId.trim()) throw new AppError("Invalid tenant ID filter", 400, "VALIDATION_ERROR");
        tenantFilter.tenantId = tenantId.trim();
    }
    const tenants = await tenantModel.find(tenantFilter).select("tenantId companyName databaseName").lean();
    const subscriptions = [];
    for (const tenant of tenants) {
        const connection = await tenantConnectionResolver(tenant.databaseName);
        const Subscription = getTenantModel(connection, "Subscription", subscriptionSchema);
        const filter = { tenantId: tenant.tenantId };
        if (status) filter.status = status;
        const tenantSubscriptions = await Subscription.find(filter).lean();
        subscriptions.push(...tenantSubscriptions.map((subscription) => ({
            ...subscription,
            tenant: { tenantId: tenant.tenantId, companyName: tenant.companyName },
        })));
    }
    return subscriptions;
};

const validateSubscriptionStatus = (status) => {
    if (status) {
        if (!["active", "trialing", "past_due", "cancelled", "expired"].includes(status)) {
            throw new AppError("Invalid subscription status", 400, "VALIDATION_ERROR");
        }
    }
};

export const listAdminSubscriptions = async ({
    page, limit, status, tenantId, tenantModel = Tenant, tenantConnectionResolver = getTenantConnection,
}) => {
    const paging = boundedPage(page, limit);
    validateSubscriptionStatus(status);
    const subscriptions = await collectTenantSubscriptions({ status, tenantId, tenantModel, tenantConnectionResolver });
    subscriptions.sort((left, right) => new Date(right.createdAt || 0) - new Date(left.createdAt || 0));
    return paginationResult(
        subscriptions.slice(paging.skip, paging.skip + paging.limit),
        subscriptions.length,
        paging.page,
        paging.limit,
    );
};

export const listAdminPayments = async ({ page, limit, status, tenantId, paymentModel = StripePayment }) => {
    const paging = boundedPage(page, limit);
    const filter = {};
    if (status) {
        if (!["paid", "failed"].includes(status)) throw new AppError("Invalid payment status", 400, "VALIDATION_ERROR");
        filter.status = status;
    }
    if (tenantId !== undefined) {
        if (typeof tenantId !== "string" || !tenantId.trim()) throw new AppError("Invalid tenant ID filter", 400, "VALIDATION_ERROR");
        filter.tenantId = tenantId.trim();
    }
    const [items, total] = await Promise.all([
        paymentModel.find(filter).sort({ createdAt: -1 }).skip(paging.skip).limit(paging.limit).lean(),
        paymentModel.countDocuments(filter),
    ]);
    return paginationResult(items, total, paging.page, paging.limit);
};

export const getAdminBillingAnalytics = async ({
    tenantModel = Tenant, paymentModel = StripePayment, planModel = SubscriptionPlan,
    tenantConnectionResolver = getTenantConnection,
}) => {
    const [tenants, subscriptions, payments] = await Promise.all([
        tenantModel.countDocuments(),
        collectTenantSubscriptions({ tenantModel, tenantConnectionResolver }),
        paymentModel.aggregate([
            { $group: { _id: "$status", count: { $sum: 1 }, amountPaid: { $sum: "$amountPaid" } } },
        ]),
    ]);
    const statusCounts = {};
    const planCounts = new Map();
    for (const subscription of subscriptions) {
        statusCounts[subscription.status] = (statusCounts[subscription.status] || 0) + 1;
        const key = String(subscription.planId);
        const item = planCounts.get(key) || { _id: subscription.planId, count: 0 };
        item.count += 1;
        planCounts.set(key, item);
    }
    const plans = [...planCounts.values()];
    const planRows = await planModel.find({ _id: { $in: plans.map((row) => row._id) } }).select("name slug").lean();
    const planNames = new Map(planRows.map((plan) => [String(plan._id), plan.name]));
    return {
        tenants,
        subscriptions: statusCounts,
        payments: Object.fromEntries(payments.map((row) => [row._id, { count: row.count, amountPaid: row.amountPaid }])),
        plans: plans.map((row) => ({ planId: row._id, name: planNames.get(String(row._id)) || null, subscriptions: row.count })),
    };
};

export const listAdminPlans = async ({ page, limit, active, planModel = SubscriptionPlan }) => {
    const paging = boundedPage(page, limit);
    const filter = {};
    if (active !== undefined) {
        if (!["true", "false"].includes(active)) throw new AppError("Active must be true or false", 400, "VALIDATION_ERROR");
        filter.isActive = active === "true";
    }
    const [items, total] = await Promise.all([
        planModel.find(filter).sort({ price: 1 }).skip(paging.skip).limit(paging.limit).lean(),
        planModel.countDocuments(filter),
    ]);
    return paginationResult(items, total, paging.page, paging.limit);
};

export const createAdminPlan = async ({ data, planModel = SubscriptionPlan }) => {
    try {
        return await planModel.create(data);
    } catch (error) {
        if (error.code === 11000) throw new AppError("Plan name or slug already exists", 409, "CONFLICT");
        throw error;
    }
};

export const updateAdminPlan = async ({ id, data, planModel = SubscriptionPlan }) => {
    if (!mongoose.Types.ObjectId.isValid(id)) throw new AppError("Invalid plan ID", 400, "VALIDATION_ERROR");
    const plan = await planModel.findById(id);
    if (!plan) throw new AppError("Subscription plan not found", 404, "NOT_FOUND");
    Object.assign(plan, data);
    try {
        return await plan.save();
    } catch (error) {
        if (error.code === 11000) throw new AppError("Plan slug already exists", 409, "CONFLICT");
        throw error;
    }
};
