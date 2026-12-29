/**
 * Prints the exact Stripe webhook URL and .env values for public staging.
 *
 * Usage:
 *   set STAGING_DOMAIN=api.staging.example.com
 *   set STAGING_APP_URL=https://app.staging.example.com   (optional frontend)
 *   node scripts/printStagingStripeWebhook.js
 */
const domain = (process.env.STAGING_DOMAIN || "").trim().toLowerCase();
const appUrl = (process.env.STAGING_APP_URL || "").trim().replace(/\/$/, "");

if (!domain) {
    console.error(JSON.stringify({ ok: false, error: "STAGING_DOMAIN is required" }));
    process.exit(1);
}

const apiBase = `https://${domain}`;
const webhookUrl = `${apiBase}/api/subscriptions/webhook`;
const frontend = appUrl || "https://YOUR_STAGING_FRONTEND_ORIGIN";

const checklist = {
    ok: true,
    stripeDashboard: {
        url: "https://dashboard.stripe.com/test/webhooks",
        endpointUrl: webhookUrl,
        eventsToEnable: [
            "checkout.session.completed",
            "customer.subscription.created",
            "customer.subscription.updated",
            "customer.subscription.deleted",
            "invoice.paid",
            "invoice.payment_failed",
        ],
        afterCreate: "Copy Signing secret (whsec_...) into backend/.env as STRIPE_WEBHOOK_SECRET",
    },
    envUpdates: {
        CLIENT_URL: frontend,
        STRIPE_CHECKOUT_SUCCESS_URL: `${frontend}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
        STRIPE_CHECKOUT_CANCEL_URL: `${frontend}/billing/cancel`,
        STRIPE_WEBHOOK_SECRET: "whsec_...from_stripe_dashboard",
    },
    verify: [
        `curl -s ${apiBase}/health`,
        `curl -s ${apiBase}/ready`,
        "Stripe Dashboard → Webhooks → Send test event",
        "Restart backend after updating STRIPE_WEBHOOK_SECRET",
    ],
};

console.log(JSON.stringify(checklist, null, 2));
