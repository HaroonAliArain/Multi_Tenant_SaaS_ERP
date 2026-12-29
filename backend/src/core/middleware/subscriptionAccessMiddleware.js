import AppError from "../errors/appError.js";
import getTenantModel from "../utils/getTenantModel.js";
import { subscriptionSchema } from "../../modules/subscriptions/models/subscriptionModel.js";
import sendBillingNotice from "../../modules/subscriptions/services/sendBillingNotice.js";
import logger from "../utils/logger.js";

const PAST_DUE_GRACE_PERIOD_MS = 3 * 24 * 60 * 60 * 1000;
const BILLING_ACCESS_PATHS = ["/api/auth/", "/api/subscriptions/"];

const isBillingAccessPath = (path = "") => BILLING_ACCESS_PATHS.some((prefix) =>
    path.startsWith(prefix)
);

const subscriptionAccessMiddleware = ({
    now = () => new Date(),
    billingNotice = sendBillingNotice,
    loggerInstance = logger,
} = {}) => async (req, res, next) => {
    if (isBillingAccessPath(req.originalUrl)
        || req.user?.role === "super_admin") {
        return next();
    }

    if (!req.tenant?.plan || !req.tenantConnection || !req.user?.tenantId) {
        throw new AppError(
            "Subscription access checks require a resolved tenant context",
            500,
            "TENANT_CONTEXT_INVALID"
        );
    }

    const Subscription = getTenantModel(
        req.tenantConnection,
        "Subscription",
        subscriptionSchema
    );
    const subscription = await Subscription.findOne({
        tenantId: req.user.tenantId,
    }).lean();

    if (!subscription) {
        if (req.tenant.plan === "free") {
            return next();
        }
        throw new AppError(
            "Paid tenant subscription state is unavailable",
            503,
            "SUBSCRIPTION_STATE_UNAVAILABLE"
        );
    }

    if (subscription.status === "active" || subscription.status === "trialing") {
        if (subscription.endDate && now() >= new Date(subscription.endDate)) {
            throw new AppError(
                "Subscription access is restricted. Update billing to restore business API access.",
                403,
                "SUBSCRIPTION_ACCESS_RESTRICTED",
                { subscriptionStatus: subscription.status }
            );
        }
        return next();
    }

    if (subscription.status === "past_due") {
        const pastDueSince = subscription.pastDueSince || subscription.updatedAt;
        const pastDueTimestamp = pastDueSince instanceof Date
            ? pastDueSince.getTime()
            : new Date(pastDueSince).getTime();
        const elapsedMs = now().getTime() - pastDueTimestamp;

        if (Number.isFinite(pastDueTimestamp)
            && elapsedMs >= 0
            && elapsedMs < PAST_DUE_GRACE_PERIOD_MS) {
            return next();
        }

        try {
            const noticeClaim = await Subscription.findOneAndUpdate(
                {
                    tenantId: req.user.tenantId,
                    status: "past_due",
                    gracePeriodNoticeSentAt: null,
                },
                { $set: { gracePeriodNoticeSentAt: now() } },
                { new: true }
            );
            if (noticeClaim) {
                await billingNotice({
                    tenantId: req.user.tenantId,
                    tenantConnection: req.tenantConnection,
                    title: "Subscription grace period ended",
                    message: "Your payment grace period has ended. Business API access is restricted until you update your billing details.",
                });
            }
        } catch (error) {
            loggerInstance.error("Failed to send subscription grace period notice", {
                tenantId: req.user.tenantId,
                error: error.message,
            });
        }
    }

    throw new AppError(
        "Subscription access is restricted. Update billing to restore business API access.",
        403,
        "SUBSCRIPTION_ACCESS_RESTRICTED",
        {
            subscriptionStatus: subscription.status,
            gracePeriodDays: 3,
        }
    );
};

export { PAST_DUE_GRACE_PERIOD_MS };
export default subscriptionAccessMiddleware;
