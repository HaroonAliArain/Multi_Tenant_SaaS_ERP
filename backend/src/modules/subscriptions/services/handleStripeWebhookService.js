import mongoose from "mongoose";

import AppError from "../../../core/errors/appError.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";
import { getTenantConnection } from "../../../config/tenantDb.js";
import Tenant from "../../tenant/models/tenantModel.js";
import { subscriptionSchema } from "../models/subscriptionModel.js";
import { subscriptionPlanSchema } from "../models/subscriptionPlanModel.js";
import StripeWebhookEvent from "../models/stripeWebhookEventModel.js";
import StripePayment from "../models/stripePaymentModel.js";
import sendBillingNotice from "./sendBillingNotice.js";
import logger from "../../../core/utils/logger.js";
import { basePlanSlug } from "../../../core/middleware/planFeatureMiddleware.js";

const SubscriptionPlan = mongoose.models.SubscriptionPlan
    || mongoose.model("SubscriptionPlan", subscriptionPlanSchema);

const mapStripeStatus = (status) => {
    switch (status) {
        case "active":
            return "active";
        case "trialing":
            return "trialing";
        case "past_due":
        case "unpaid":
        case "incomplete":
        case "paused":
            return "past_due";
        case "canceled":
            return "cancelled";
        case "incomplete_expired":
            return "expired";
        default:
            throw new AppError(
                `Unsupported Stripe subscription status: ${status}`,
                400,
                "STRIPE_EVENT_INVALID"
            );
    }
};

const toDate = (timestamp) => timestamp ? new Date(timestamp * 1000) : null;

const getStripeSubscriptionId = (object) => {
    const subscription = object.subscription
        || object.parent?.subscription_details?.subscription;
    return typeof subscription === "string" ? subscription : subscription?.id;
};

const syncSubscription = async (
    stripeSubscription,
    {
        cancelled = false,
        eventCreatedAt,
        tenantModel,
        subscriptionPlanModel,
        tenantConnectionResolver,
        billingNotice = sendBillingNotice,
        loggerInstance = logger,
    } = {}
) => {
    const { tenantId, planId, billingCycle } = stripeSubscription.metadata || {};

    if (!tenantId || !planId || !["monthly", "yearly"].includes(billingCycle)) {
        throw new AppError(
            "Stripe subscription is missing tenant or plan metadata",
            400,
            "STRIPE_EVENT_INVALID"
        );
    }

    if (!mongoose.Types.ObjectId.isValid(planId)) {
        throw new AppError("Stripe subscription has an invalid plan ID", 400, "STRIPE_EVENT_INVALID");
    }

    const TenantModel = tenantModel || Tenant;
    const PlanModel = subscriptionPlanModel || SubscriptionPlan;
    const resolveConnection = tenantConnectionResolver || getTenantConnection;

    const [tenant, plan] = await Promise.all([
        TenantModel.findOne({ tenantId, status: { $ne: "deleted" } }).lean(),
        PlanModel.findOne({ _id: planId, isActive: true }).lean(),
    ]);

    if (!tenant) {
        throw new AppError("Tenant referenced by Stripe was not found", 404, "NOT_FOUND");
    }

    if (!plan) {
        throw new AppError("Subscription plan referenced by Stripe was not found", 404, "NOT_FOUND");
    }

    if (!["free", "starter", "professional", "enterprise"].includes(plan.slug)) {
        throw new AppError("Stripe plan slug is not supported for tenants", 400, "STRIPE_EVENT_INVALID");
    }

    const tenantConnection = await resolveConnection(tenant.databaseName);
    const Subscription = getTenantModel(tenantConnection, "Subscription", subscriptionSchema);
    const status = cancelled ? "cancelled" : mapStripeStatus(stripeSubscription.status);
    const currentPeriodStart = toDate(stripeSubscription.current_period_start);
    const currentPeriodEnd = toDate(stripeSubscription.current_period_end);

    const subscription = await Subscription.findOne({ tenantId });
    const eventTimestamp = eventCreatedAt ? new Date(eventCreatedAt * 1000) : null;
    if (eventTimestamp
        && subscription?.stripeEventCreatedAt
        && eventTimestamp < subscription.stripeEventCreatedAt) {
        return;
    }

    const values = {
        planId: plan._id,
        billingCycle,
        status,
        startDate: currentPeriodStart || subscription?.startDate || new Date(),
        endDate: cancelled || stripeSubscription.cancel_at_period_end
            ? currentPeriodEnd
            : null,
        currentPeriodStart,
        currentPeriodEnd,
        autoRenew: !cancelled && !stripeSubscription.cancel_at_period_end,
        cancelledAt: cancelled
            ? toDate(stripeSubscription.canceled_at) || new Date()
            : stripeSubscription.cancel_at_period_end
                ? subscription?.cancelledAt || new Date()
                : null,
        pastDueSince: status === "past_due"
            ? subscription?.status === "past_due"
                ? subscription.pastDueSince || eventTimestamp || new Date()
                : eventTimestamp || new Date()
            : null,
        gracePeriodNoticeSentAt: status === "past_due"
            ? subscription?.gracePeriodNoticeSentAt || null
            : null,
        stripeCustomerId: typeof stripeSubscription.customer === "string"
            ? stripeSubscription.customer
            : stripeSubscription.customer?.id,
        stripeSubscriptionId: stripeSubscription.id,
        stripeEventCreatedAt: eventTimestamp || subscription?.stripeEventCreatedAt || null,
    };
    const cancellationScheduled = !cancelled
        && Boolean(stripeSubscription.cancel_at_period_end)
        && subscription?.autoRenew === true;

    if (subscription) {
        Object.assign(subscription, values);
        await subscription.save();
    } else {
        await Subscription.create({ tenantId, ...values });
    }

    if (status === "cancelled" || status === "expired") {
        await TenantModel.updateOne({ tenantId }, { plan: "free" });
    } else {
        // Tenant.plan enum is base-only (starter/professional/enterprise); yearly catalog
        // slugs must be normalized so planLimitMiddleware / PlanGate stay consistent.
        await TenantModel.updateOne(
            { tenantId },
            { plan: basePlanSlug(plan.slug) }
        );
    }

    if (cancelled || cancellationScheduled) {
        try {
            await billingNotice({
                tenantId,
                tenantConnection,
                title: cancelled ? "Subscription cancelled" : "Subscription cancellation scheduled",
                message: cancelled
                    ? "Your subscription has ended and the tenant is now on the Free plan."
                    : `Your subscription is scheduled to end on ${currentPeriodEnd?.toISOString() || "the end of the current billing period"}.`,
            });
        } catch (error) {
            loggerInstance.error("Failed to send subscription cancellation notice", {
                tenantId,
                error: error.message,
            });
        }
    }
};

const recordInvoice = async (invoice, tenantId, status, paymentModel = StripePayment) => {
    if (!invoice.id) {
        throw new AppError("Stripe invoice has no ID", 400, "STRIPE_EVENT_INVALID");
    }

    const subscriptionId = getStripeSubscriptionId(invoice);
    await paymentModel.findOneAndUpdate(
        { stripeInvoiceId: invoice.id },
        {
            $set: {
                tenantId,
                stripeInvoiceId: invoice.id,
                stripeCustomerId: typeof invoice.customer === "string"
                    ? invoice.customer
                    : invoice.customer?.id || null,
                stripeSubscriptionId: subscriptionId,
                amountDue: (invoice.amount_due || 0) / 100,
                amountPaid: (invoice.amount_paid || 0) / 100,
                currency: invoice.currency,
                status,
                hostedInvoiceUrl: invoice.hosted_invoice_url || null,
                invoicePdf: invoice.invoice_pdf || null,
                paidAt: status === "paid"
                    ? new Date((invoice.status_transitions?.paid_at || Math.floor(Date.now() / 1000)) * 1000)
                    : null,
            },
        },
        { upsert: true, new: true, runValidators: true }
    );
};

const handleStripeWebhook = async ({
    event,
    stripe,
    tenantModel,
    subscriptionPlanModel,
    tenantConnectionResolver,
    eventModel = StripeWebhookEvent,
    paymentModel = StripePayment,
    billingNotice = sendBillingNotice,
    loggerInstance = logger,
}) => {
    const object = event.data?.object;
    if (!object) {
        throw new AppError("Stripe event has no event object", 400, "STRIPE_EVENT_INVALID");
    }

    try {
        await eventModel.create({
            eventId: event.id,
            eventType: event.type,
            status: "processing",
        });
    } catch (error) {
        if (error?.code === 11000) {
            return;
        }
        throw error;
    }

    try {
        switch (event.type) {
        case "checkout.session.completed": {
            if (object.mode !== "subscription") {
                break;
            }
            const subscriptionId = typeof object.subscription === "string"
                ? object.subscription
                : object.subscription?.id;
            if (!subscriptionId) {
                throw new AppError(
                    "Completed checkout session has no subscription",
                    400,
                    "STRIPE_EVENT_INVALID"
                );
            }
            const stripeSubscription = await stripe.subscriptions.retrieve(subscriptionId);
            await syncSubscription(stripeSubscription, {
                eventCreatedAt: event.created,
                tenantModel,
                subscriptionPlanModel,
                tenantConnectionResolver,
                billingNotice,
                loggerInstance,
            });
            break;
        }
        case "customer.subscription.created":
        case "customer.subscription.updated":
            await syncSubscription(object, {
                eventCreatedAt: event.created,
                tenantModel,
                subscriptionPlanModel,
                tenantConnectionResolver,
                billingNotice,
                loggerInstance,
            });
            break;
        case "customer.subscription.deleted":
            await syncSubscription(object, {
                cancelled: true,
                eventCreatedAt: event.created,
                tenantModel,
                subscriptionPlanModel,
                tenantConnectionResolver,
                billingNotice,
                loggerInstance,
            });
            break;
        case "invoice.payment_succeeded":
        case "invoice.payment_failed": {
            const subscriptionId = getStripeSubscriptionId(object);
            if (!subscriptionId) {
                break;
            }
            const stripeSubscription = await stripe.subscriptions.retrieve(subscriptionId);
            if (event.type === "invoice.payment_failed") {
                stripeSubscription.status = "past_due";
            }
            await syncSubscription(stripeSubscription, {
                eventCreatedAt: event.created,
                tenantModel,
                subscriptionPlanModel,
                tenantConnectionResolver,
                billingNotice,
                loggerInstance,
            });
            await recordInvoice(
                object,
                stripeSubscription.metadata.tenantId,
                event.type === "invoice.payment_failed" ? "failed" : "paid",
                paymentModel
            );
            if (event.type === "invoice.payment_failed") {
                try {
                    const TenantModel = tenantModel || Tenant;
                    const tenant = await TenantModel.findOne({
                        tenantId: stripeSubscription.metadata.tenantId,
                        status: { $ne: "deleted" },
                    }).lean();
                    if (!tenant) {
                        throw new AppError(
                            "Tenant referenced by Stripe was not found",
                            404,
                            "NOT_FOUND"
                        );
                    }
                    const resolveConnection = tenantConnectionResolver || getTenantConnection;
                    const tenantConnection = await resolveConnection(tenant.databaseName);
                    await billingNotice({
                        tenantId: tenant.tenantId,
                        tenantConnection,
                        title: "Payment failed",
                        message: "Your latest subscription payment failed. Update your billing method to avoid an interruption to business API access.",
                    });
                } catch (error) {
                    loggerInstance.error("Failed to send payment failure notice", {
                        tenantId: stripeSubscription.metadata.tenantId,
                        error: error.message,
                    });
                }
            }
            break;
        }
        default:
            break;
        }

        await eventModel.updateOne(
            { eventId: event.id },
            { $set: { status: "processed", processedAt: new Date() } }
        );
    } catch (error) {
        try {
            await eventModel.deleteOne({ eventId: event.id, status: "processing" });
        } catch (cleanupError) {
            loggerInstance.error("Failed to release Stripe webhook event claim", {
                eventId: event.id,
                error: cleanupError.message,
            });
        }
        throw error;
    }
};

export default handleStripeWebhook;