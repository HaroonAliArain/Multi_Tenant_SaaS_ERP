import mongoose from "mongoose";

const stripeWebhookEventSchema = new mongoose.Schema({
    eventId: {
        type: String,
        required: true,
        unique: true,
    },
    eventType: {
        type: String,
        required: true,
    },
    status: {
        type: String,
        enum: ["processing", "processed"],
        required: true,
        default: "processing",
    },
    processedAt: {
        type: Date,
        default: null,
    },
}, { timestamps: true });

const StripeWebhookEvent = mongoose.models.StripeWebhookEvent
    || mongoose.model("StripeWebhookEvent", stripeWebhookEventSchema);

export default StripeWebhookEvent;
