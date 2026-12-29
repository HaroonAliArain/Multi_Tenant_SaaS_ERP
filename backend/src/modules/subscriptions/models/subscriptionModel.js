import mongoose from "mongoose";

const subscriptionSchema = new mongoose.Schema({
    tenantId: {
        type: String,
        required: true,
        index: true,
        trim: true,
    },
    planId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "SubscriptionPlan",
        required: true,
    },
    status: {
        type: String,
        required: true,
        enum: ["active", "trialing", "past_due", "cancelled", "expired"],
        default: "active",
    },
    billingCycle: {
        type: String,
        required: true,
        enum: ["monthly", "yearly"],
    },
    startDate: {
        type: Date,
        required: true,
        default: Date.now,
    },
    endDate: {
        type: Date,
        default: null,
    },
    pastDueSince: {
        type: Date,
        default: null,
    },
    gracePeriodNoticeSentAt: {
        type: Date,
        default: null,
    },
    currentPeriodStart: {
        type: Date,
        default: null,
    },
    currentPeriodEnd: {
        type: Date,
        default: null,
    },
    autoRenew: {
        type: Boolean,
        default: true,
    },
    cancelledAt: {
        type: Date,
        default: null,
    },
    stripeCustomerId: {
        type: String,
        default: null,
        trim: true,
    },
    stripeSubscriptionId: {
        type: String,
        default: null,
        trim: true,
    },
    stripeEventCreatedAt: {
        type: Date,
        default: null,
    },
}, { timestamps: true });

subscriptionSchema.index({ tenantId: 1, status: 1 });
subscriptionSchema.index({ tenantId: 1, createdAt: -1 });
subscriptionSchema.index({ stripeCustomerId: 1 });
subscriptionSchema.index({ stripeSubscriptionId: 1 });

export { subscriptionSchema };