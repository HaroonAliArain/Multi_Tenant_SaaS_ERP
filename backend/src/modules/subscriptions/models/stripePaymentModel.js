import mongoose from "mongoose";

const stripePaymentSchema = new mongoose.Schema({
    tenantId: {
        type: String,
        required: true,
        index: true,
    },
    stripeInvoiceId: {
        type: String,
        required: true,
        unique: true,
    },
    stripeCustomerId: {
        type: String,
        default: null,
    },
    stripeSubscriptionId: {
        type: String,
        required: true,
    },
    amountDue: {
        type: Number,
        required: true,
        min: 0,
    },
    amountPaid: {
        type: Number,
        required: true,
        min: 0,
    },
    currency: {
        type: String,
        required: true,
        lowercase: true,
    },
    status: {
        type: String,
        required: true,
        enum: ["paid", "failed"],
    },
    hostedInvoiceUrl: {
        type: String,
        default: null,
    },
    invoicePdf: {
        type: String,
        default: null,
    },
    paidAt: {
        type: Date,
        default: null,
    },
}, { timestamps: true });

const StripePayment = mongoose.models.StripePayment
    || mongoose.model("StripePayment", stripePaymentSchema);

export default StripePayment;
