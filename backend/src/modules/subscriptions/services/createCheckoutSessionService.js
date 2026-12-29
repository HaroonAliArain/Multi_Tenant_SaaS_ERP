import mongoose from "mongoose";

import AppError from "../../../core/errors/appError.js";
import getStripeClient from "../../../config/stripe.js";
import env from "../../../config/env.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";
import { pkrToStripeUsdCents, pkrToUsd } from "../../../core/utils/currency.js";
import { userSchema } from "../../users/models/userModel.js";
import { subscriptionSchema } from "../models/subscriptionModel.js";
import { subscriptionPlanSchema } from "../models/subscriptionPlanModel.js";

const SubscriptionPlan = mongoose.models.SubscriptionPlan
    || mongoose.model("SubscriptionPlan", subscriptionPlanSchema);

const createCheckoutSession = async ({
    tenantConnection,
    tenantId,
    planId,
    billingCycle,
}, stripe = getStripeClient()) => {
    if (!mongoose.Types.ObjectId.isValid(planId)) {
        throw new AppError("Invalid subscription plan ID", 400, "VALIDATION_ERROR");
    }

    const plan = await SubscriptionPlan.findOne({
        _id: planId,
        isActive: true,
    }).lean();

    if (!plan) {
        throw new AppError("Subscription plan not found", 404, "NOT_FOUND");
    }

    if (plan.billingCycle !== billingCycle) {
        throw new AppError(
            "Billing cycle does not match the selected plan",
            400,
            "VALIDATION_ERROR"
        );
    }

    // Plans are priced in PKR for display; Stripe Checkout charges USD.
    const unitAmount = pkrToStripeUsdCents(plan.price);
    const usdMajor = pkrToUsd(plan.price);
    if (!Number.isFinite(plan.price)
        || plan.price < 0
        || !Number.isSafeInteger(unitAmount)
        || unitAmount < 50) {
        throw new AppError(
            "Subscription plan price must convert to a valid USD amount of at least 0.50",
            400,
            "VALIDATION_ERROR"
        );
    }

    const TenantUser = getTenantModel(tenantConnection, "User", userSchema);
    const owner = await TenantUser.findOne({
        tenantId,
        role: "company_owner",
        isActive: true,
    }).select("email");

    if (!owner?.email) {
        throw new AppError(
            "An active company owner email is required for checkout",
            400,
            "VALIDATION_ERROR"
        );
    }

    const Subscription = getTenantModel(tenantConnection, "Subscription", subscriptionSchema);
    const subscription = await Subscription.findOne({ tenantId }).lean();

    if (subscription?.stripeSubscriptionId
        && ["active", "trialing", "past_due"].includes(subscription.status)) {
        throw new AppError(
            "This tenant already has a Stripe subscription. Cancel it before starting another checkout.",
            409,
            "SUBSCRIPTION_ALREADY_ACTIVE"
        );
    }

    const successUrl = env.stripeCheckoutSuccessUrl
        || `${env.clientUrl}/billing/success?session_id={CHECKOUT_SESSION_ID}`;
    const cancelUrl = env.stripeCheckoutCancelUrl
        || `${env.clientUrl}/billing/cancel`;

    const session = await stripe.checkout.sessions.create({
        mode: "subscription",
        customer: subscription?.stripeCustomerId || undefined,
        customer_email: subscription?.stripeCustomerId ? undefined : owner.email,
        line_items: [{
            quantity: 1,
            price_data: {
                currency: "usd",
                unit_amount: unitAmount,
                product_data: {
                    name: plan.name,
                    description: plan.description
                        || `${plan.name} ERP subscription (Rs ${Math.round(plan.price)} ≈ $${usdMajor} USD)`,
                },
                recurring: {
                    interval: billingCycle === "yearly" ? "year" : "month",
                },
            },
        }],
        metadata: {
            tenantId,
            planId: plan._id.toString(),
            billingCycle,
            pricePkr: String(plan.price),
            priceUsd: String(usdMajor),
        },
        subscription_data: {
            metadata: {
                tenantId,
                planId: plan._id.toString(),
                billingCycle,
                pricePkr: String(plan.price),
                priceUsd: String(usdMajor),
            },
        },
        success_url: successUrl,
        cancel_url: cancelUrl,
    });

    return {
        sessionId: session.id,
        checkoutUrl: session.url,
    };
};

export default createCheckoutSession;