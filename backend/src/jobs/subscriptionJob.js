import Tenant from "../modules/tenant/models/tenantModel.js";
import { subscriptionSchema } from "../modules/subscriptions/models/subscriptionModel.js";
import { getTenantConnection } from "../config/tenantDb.js";
import getTenantModel from "../core/utils/getTenantModel.js";
import sendBillingNotice from "../modules/subscriptions/services/sendBillingNotice.js";
import logger from "../core/utils/logger.js";
import { createQueue, createWorker } from "../config/redis.js";

const QUEUE_NAME = "subscription-reconciliation";
const GRACE_PERIOD_MS = 3 * 24 * 60 * 60 * 1000; // 3 days
const EXPIRY_WARNING_THRESHOLD_MS = 3 * 24 * 60 * 60 * 1000; // 3 days

const runSubscriptionJob = async () => {
    const now = new Date();
    const summary = {
        reconciled: 0,
        graceExpired: 0,
        cancelledPeriodEnd: 0,
        expiringNoticesSent: 0,
        errors: 0,
        tenantsScanned: 0,
    };

    const tenants = await Tenant.find({ status: { $ne: "deleted" } })
        .select("tenantId databaseName")
        .lean();

    for (const tenant of tenants) {
        summary.tenantsScanned += 1;
        let connection = null;

        try {
            connection = await getTenantConnection(tenant.databaseName);
            const Subscription = getTenantModel(connection, "Subscription", subscriptionSchema);
            const subscriptions = await Subscription.find({
                tenantId: tenant.tenantId,
                status: { $in: ["active", "past_due", "trialing"] },
            });

            for (const sub of subscriptions) {
                summary.reconciled += 1;
                try {
                    // 1. Past-due grace period check
                    if (sub.status === "past_due") {
                        const pastDueSince = sub.pastDueSince || sub.updatedAt || sub.createdAt;
                        const elapsed = now.getTime() - new Date(pastDueSince).getTime();

                        if (elapsed >= GRACE_PERIOD_MS && !sub.graceExpiredNoticeSent) {
                            await sendBillingNotice({
                                tenantId: tenant.tenantId,
                                tenantConnection: connection,
                                title: "Subscription Grace Period Expired",
                                message: "Your payment grace period has expired. Please update your payment method to restore full ERP operational access.",
                            });

                            sub.graceExpiredNoticeSent = true;
                            await sub.save();
                            summary.graceExpired += 1;

                            logger.warn("Subscription grace period expired for tenant", {
                                tenantId: tenant.tenantId,
                            });
                        }
                    }

                    // 2. Cancellation scheduled at period end
                    if (sub.cancelAtPeriodEnd && sub.currentPeriodEnd && new Date(sub.currentPeriodEnd) <= now) {
                        sub.status = "cancelled";
                        sub.cancelAtPeriodEnd = false;
                        await sub.save();

                        await Tenant.findOneAndUpdate(
                            { tenantId: tenant.tenantId },
                            { plan: "free", status: "active" }
                        );

                        await sendBillingNotice({
                            tenantId: tenant.tenantId,
                            tenantConnection: connection,
                            title: "Subscription Cancelled",
                            message: "Your subscription period has ended and the plan has been cancelled.",
                        });

                        summary.cancelledPeriodEnd += 1;
                        logger.info("Subscription marked cancelled at period end", {
                            tenantId: tenant.tenantId,
                        });
                    }

                    // 3. Upcoming renewal / expiration warning notice
                    if (sub.status === "active" && sub.currentPeriodEnd) {
                        const timeLeft = new Date(sub.currentPeriodEnd).getTime() - now.getTime();
                        if (timeLeft > 0 && timeLeft <= EXPIRY_WARNING_THRESHOLD_MS && !sub.expiryWarningNoticeSent) {
                            await sendBillingNotice({
                                tenantId: tenant.tenantId,
                                tenantConnection: connection,
                                title: "Subscription Renewal Notice",
                                message: `Your subscription is due for renewal on ${new Date(sub.currentPeriodEnd).toLocaleDateString()}. Please ensure your payment method is up to date.`,
                            });

                            sub.expiryWarningNoticeSent = true;
                            await sub.save();
                            summary.expiringNoticesSent += 1;
                        }
                    }
                } catch (err) {
                    summary.errors += 1;
                    logger.error("Error reconciling subscription for tenant", {
                        tenantId: tenant.tenantId,
                        error: err.message,
                    });
                }
            }
        } catch (err) {
            summary.errors += 1;
            logger.error("Error scanning tenant subscriptions", {
                tenantId: tenant.tenantId,
                error: err.message,
            });
        }
    }

    logger.info("Subscription reconciliation job completed", summary);
    return summary;
};

const subscriptionQueue = createQueue(QUEUE_NAME);

const subscriptionWorker = createWorker(QUEUE_NAME, async (job) => {
    logger.info(`Starting subscription job execution [${job.id}]`, job.data);
    return runSubscriptionJob();
});

export {
    runSubscriptionJob,
    subscriptionQueue,
    subscriptionWorker,
};
export default runSubscriptionJob;
