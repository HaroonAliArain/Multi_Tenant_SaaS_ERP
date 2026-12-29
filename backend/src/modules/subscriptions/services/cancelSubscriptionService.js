import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";
import getStripeClient from "../../../config/stripe.js";
import { subscriptionSchema } from "../models/subscriptionModel.js";

const cancelSubscription = async ({
    tenantConnection,
    tenantId,
}, stripe = getStripeClient()) => {
    const Subscription = getTenantModel(tenantConnection, "Subscription", subscriptionSchema);
    const subscription = await Subscription.findOne({ tenantId });

    if (!subscription?.stripeSubscriptionId && !subscription?.planId) {
        throw new AppError(
            "No Stripe subscription is currently associated with this tenant",
            404,
            "NOT_FOUND"
        );
    }

    if (subscription.status === "cancelled" || (!subscription.autoRenew && subscription.cancelAtPeriodEnd)) {
        return subscription;
    }

    if (subscription.stripeSubscriptionId && !subscription.stripeSubscriptionId.startsWith("sub_sandbox")) {
        await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
            cancel_at_period_end: true,
        });
    }

    subscription.autoRenew = false;
    subscription.cancelAtPeriodEnd = true;
    subscription.cancelledAt = new Date();
    if (!subscription.currentPeriodEnd) {
        subscription.currentPeriodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    }
    subscription.endDate = subscription.currentPeriodEnd;
    await subscription.save();

    return subscription;
};

export default cancelSubscription;
