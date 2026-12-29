import mongoose from "mongoose";
import AppError from "../errors/appError.js";
import { subscriptionPlanSchema } from "../../modules/subscriptions/models/subscriptionPlanModel.js";
import getTenantStorageUsageBytes from "../../modules/subscriptions/services/tenantStorageUsageService.js";
import { basePlanSlug } from "./planFeatureMiddleware.js";

const SubscriptionPlan = mongoose.models.SubscriptionPlan
    || mongoose.model("SubscriptionPlan", subscriptionPlanSchema);

/**
 * Rejects uploads that would exceed the tenant plan's maxStorage (GB).
 * Place after multer so req.file.size is available.
 */
const storageLimitMiddleware = async (req, res, next) => {
    try {
        if (!req.tenant?.plan || !req.tenantConnection || !req.user?.tenantId) {
            throw new AppError(
                "Storage limit checks require a resolved tenant context",
                500,
                "TENANT_CONTEXT_INVALID"
            );
        }

        const incomingBytes = Number(req.file?.size) || 0;
        if (incomingBytes <= 0) {
            return next();
        }

        const planSlug = basePlanSlug(req.tenant.plan);
        const plan = await SubscriptionPlan.findOne({
            slug: planSlug,
            isActive: true,
        }).select("limits.maxStorage").lean();

        const maxStorageGb = plan?.limits?.maxStorage;
        if (maxStorageGb === null || maxStorageGb === undefined) {
            return next();
        }

        const maxBytes = Number(maxStorageGb) * 1024 * 1024 * 1024;
        if (!Number.isFinite(maxBytes) || maxBytes < 0) {
            throw new AppError(
                "The storage limit is invalid in the subscription plan",
                500,
                "SUBSCRIPTION_PLAN_LIMIT_INVALID"
            );
        }

        const usedBytes = await getTenantStorageUsageBytes(
            req.tenantConnection,
            req.user.tenantId
        );

        if (usedBytes + incomingBytes > maxBytes) {
            const maxGb = Number(maxStorageGb);
            throw new AppError(
                `Your plan allows up to ${maxGb} GB of storage. Free space or upgrade to upload more.`,
                403,
                "STORAGE_LIMIT_REACHED",
                {
                    maxStorageGb: maxGb,
                    usedBytes,
                    incomingBytes,
                }
            );
        }

        return next();
    } catch (error) {
        return next(error);
    }
};

export default storageLimitMiddleware;
