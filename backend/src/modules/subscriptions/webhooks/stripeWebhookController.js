import AppError from "../../../core/errors/appError.js";
import getStripeClient from "../../../config/stripe.js";
import env from "../../../config/env.js";
import logger from "../../../core/utils/logger.js";
import handleStripeWebhook from "../services/handleStripeWebhookService.js";

const createStripeWebhookHandler = ({
    getStripe = getStripeClient,
    webhookSecret = () => env.stripeWebhookSecret,
    handleEvent = handleStripeWebhook,
} = {}) => async (req, res) => {
    const secret = typeof webhookSecret === "function" ? webhookSecret() : webhookSecret;
    if (!secret) {
        throw new AppError(
            "Stripe webhook is not configured",
            503,
            "STRIPE_NOT_CONFIGURED"
        );
    }

    const signature = req.headers["stripe-signature"];
    if (!signature || !Buffer.isBuffer(req.body)) {
        throw new AppError(
            "Stripe signature and raw request body are required",
            400,
            "STRIPE_SIGNATURE_INVALID"
        );
    }

    const stripe = getStripe();
    let event;
    try {
        event = stripe.webhooks.constructEvent(req.body, signature, secret);
    } catch (error) {
        logger.warn(`Stripe webhook signature verification failed: ${error.message}`);
        throw new AppError(
            "Invalid Stripe webhook signature",
            400,
            "STRIPE_SIGNATURE_INVALID"
        );
    }

    await handleEvent({ event, stripe });

    return res.status(200).json({ received: true });
};

const stripeWebhookController = createStripeWebhookHandler();

export { createStripeWebhookHandler };
export default stripeWebhookController;