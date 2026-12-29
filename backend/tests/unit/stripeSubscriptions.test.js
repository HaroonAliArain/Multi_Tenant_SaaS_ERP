import assert from "node:assert/strict";
import mongoose from "mongoose";
import test from "node:test";

process.env.MONGODB_URI ||= "mongodb://127.0.0.1/test";
process.env.JWT_ACCESS_SECRET ||= "test-access-secret-with-at-least-32-characters";
process.env.JWT_REFRESH_SECRET ||= "test-refresh-secret-with-at-least-32-characters";

const { default: createCheckoutSession } = await import("../../src/modules/subscriptions/services/createCheckoutSessionService.js");
const { default: cancelSubscription } = await import("../../src/modules/subscriptions/services/cancelSubscriptionService.js");
const { default: handleStripeWebhook } = await import("../../src/modules/subscriptions/services/handleStripeWebhookService.js");
const { createStripeWebhookHandler } = await import("../../src/modules/subscriptions/webhooks/stripeWebhookController.js");

const planId = "507f1f77bcf86cd799439011";
const tenantId = "tenant-one";

const createEventModel = (receipts) => ({
    findOne: ({ eventId }) => ({
        lean: async () => receipts.find((receipt) => receipt.eventId === eventId) || null,
    }),
    create: async (receipt) => {
        if (receipts.some((existing) => existing.eventId === receipt.eventId)) {
            const error = new Error("Duplicate event ID");
            error.code = 11000;
            throw error;
        }
        receipts.push(receipt);
        return receipt;
    },
    updateOne: async ({ eventId }, update) => {
        const receipt = receipts.find((existing) => existing.eventId === eventId);
        if (receipt) Object.assign(receipt, update.$set);
    },
    deleteOne: async ({ eventId, status }) => {
        const index = receipts.findIndex((receipt) => (
            receipt.eventId === eventId && (!status || receipt.status === status)
        ));
        if (index !== -1) receipts.splice(index, 1);
    },
});

const createTenantModels = ({
    subscription,
    tenantUpdates,
    subscriptionCreates = [],
}) => ({
    tenantModel: {
        findOne: () => ({
            lean: async () => ({ tenantId, databaseName: "tenant_one_db" }),
        }),
        updateOne: async (...args) => tenantUpdates.push(args),
    },
    subscriptionPlanModel: {
        findOne: () => ({
            lean: async () => ({ _id: planId, slug: "starter" }),
        }),
    },
    tenantConnectionResolver: async () => ({
        models: {
            Subscription: {
                findOne: async () => subscription,
                create: async (record) => {
                    subscriptionCreates.push(record);
                    return record;
                },
            },
        },
    }),
});

test("creates a USD checkout session using server-owned plan pricing", async () => {
    const subscriptionPlanModel = mongoose.models.SubscriptionPlan;
    const originalFindOne = subscriptionPlanModel.findOne;
    const checkoutRequests = [];
    const connection = {
        models: {
            User: {
                findOne: () => ({
                    select: async () => ({ email: "owner@example.test" }),
                }),
            },
            Subscription: {
                findOne: () => ({ lean: async () => null }),
            },
        },
    };
    const stripe = {
        checkout: {
            sessions: {
                create: async (parameters) => {
                    checkoutRequests.push(parameters);
                    return { id: "cs_test_123", url: "https://checkout.stripe.test/session" };
                },
            },
        },
    };

    // Plans are stored in PKR; Stripe charges USD (≈279 PKR = 1 USD).
    // 3443 PKR → $12.34 → 1234 cents.
    subscriptionPlanModel.findOne = () => ({
        lean: async () => ({
            _id: planId,
            name: "Professional",
            description: "Professional plan",
            slug: "professional",
            price: 3443,
            billingCycle: "monthly",
        }),
    });

    try {
        const result = await createCheckoutSession({
            tenantConnection: connection,
            tenantId,
            planId,
            billingCycle: "monthly",
        }, stripe);

        assert.deepEqual(result, {
            sessionId: "cs_test_123",
            checkoutUrl: "https://checkout.stripe.test/session",
        });
        assert.equal(checkoutRequests.length, 1);
        assert.equal(checkoutRequests[0].line_items[0].price_data.currency, "usd");
        assert.equal(checkoutRequests[0].line_items[0].price_data.unit_amount, 1234);
        assert.equal(checkoutRequests[0].line_items[0].price_data.recurring.interval, "month");
        assert.equal(checkoutRequests[0].metadata.tenantId, tenantId);
        assert.equal(checkoutRequests[0].subscription_data.metadata.planId, planId);
        assert.equal(checkoutRequests[0].customer_email, "owner@example.test");
    } finally {
        subscriptionPlanModel.findOne = originalFindOne;
    }
});

test("rejects checkout when the requested billing cycle differs from the plan", async () => {
    const subscriptionPlanModel = mongoose.models.SubscriptionPlan;
    const originalFindOne = subscriptionPlanModel.findOne;
    let stripeCalled = false;

    subscriptionPlanModel.findOne = () => ({
        lean: async () => ({
            _id: planId,
            name: "Professional",
            slug: "professional",
            price: 12.34,
            billingCycle: "yearly",
        }),
    });

    try {
        await assert.rejects(
            createCheckoutSession({
                tenantConnection: { models: {} },
                tenantId,
                planId,
                billingCycle: "monthly",
            }, {
                checkout: { sessions: { create: async () => { stripeCalled = true; } } },
            }),
            (error) => error.statusCode === 400
        );
        assert.equal(stripeCalled, false);
    } finally {
        subscriptionPlanModel.findOne = originalFindOne;
    }
});

test("schedules cancellation with Stripe and records the requested end-of-period cancellation", async () => {
    const currentPeriodEnd = new Date(1_802_592_000 * 1000);
    const subscription = {
        stripeSubscriptionId: "sub_cancel_123",
        status: "active",
        autoRenew: true,
        currentPeriodEnd,
        save: async () => {},
    };
    const updateRequests = [];
    const connection = {
        models: {
            Subscription: {
                findOne: async () => subscription,
            },
        },
    };

    const result = await cancelSubscription({
        tenantConnection: connection,
        tenantId,
    }, {
        subscriptions: {
            update: async (...args) => updateRequests.push(args),
        },
    });

    assert.equal(result, subscription);
    assert.deepEqual(updateRequests, [[
        "sub_cancel_123",
        { cancel_at_period_end: true },
    ]]);
    assert.equal(subscription.autoRenew, false);
    assert.equal(subscription.endDate, currentPeriodEnd);
    assert.ok(subscription.cancelledAt instanceof Date);
});

test("keeps a cancellation scheduled for period end active until Stripe confirms deletion", async () => {
    const currentPeriodEnd = new Date(1_802_592_000 * 1000);
    const subscription = {
        planId,
        status: "active",
        autoRenew: true,
        currentPeriodEnd: new Date("2026-12-01T00:00:00.000Z"),
        save: async () => {},
    };
    const tenantUpdates = [];
    const receipts = [];
    const notices = [];
    const event = {
        id: "evt_cancel_scheduled",
        type: "customer.subscription.updated",
        created: 1_800_000_200,
        data: {
            object: {
                id: "sub_cancel_123",
                customer: "cus_cancel_123",
                status: "active",
                metadata: { tenantId, planId, billingCycle: "monthly" },
                current_period_start: 1_800_000_000,
                current_period_end: 1_802_592_000,
                cancel_at_period_end: true,
            },
        },
    };

    await handleStripeWebhook({
        event,
        stripe: {},
        ...createTenantModels({ subscription, tenantUpdates }),
        eventModel: createEventModel(receipts),
        paymentModel: {},
        billingNotice: async (notice) => notices.push(notice),
    });

    assert.equal(subscription.status, "active");
    assert.equal(subscription.autoRenew, false);
    assert.equal(subscription.endDate.getTime(), currentPeriodEnd.getTime());
    assert.deepEqual(tenantUpdates[0], [{ tenantId }, { plan: "starter" }]);
    assert.equal(receipts[0].eventId, event.id);
    assert.equal(notices[0].title, "Subscription cancellation scheduled");
});

test("downgrades the tenant after Stripe confirms subscription deletion", async () => {
    const subscription = {
        planId,
        status: "active",
        autoRenew: false,
        save: async () => {},
    };
    const tenantUpdates = [];
    const receipts = [];
    const notices = [];
    const event = {
        id: "evt_subscription_deleted",
        type: "customer.subscription.deleted",
        created: 1_800_000_300,
        data: {
            object: {
                id: "sub_cancel_123",
                customer: "cus_cancel_123",
                status: "canceled",
                canceled_at: 1_800_000_250,
                metadata: { tenantId, planId, billingCycle: "monthly" },
                current_period_start: 1_800_000_000,
                current_period_end: 1_802_592_000,
                cancel_at_period_end: true,
            },
        },
    };

    await handleStripeWebhook({
        event,
        stripe: {},
        ...createTenantModels({ subscription, tenantUpdates }),
        eventModel: createEventModel(receipts),
        paymentModel: {},
        billingNotice: async (notice) => notices.push(notice),
    });

    assert.equal(subscription.status, "cancelled");
    assert.equal(subscription.autoRenew, false);
    assert.equal(subscription.stripeSubscriptionId, "sub_cancel_123");
    assert.deepEqual(tenantUpdates[0], [{ tenantId }, { plan: "free" }]);
    assert.equal(receipts[0].eventId, event.id);
    assert.equal(notices[0].title, "Subscription cancelled");
});

test("records a successful renewal invoice once and keeps the subscription active", async () => {
    const subscription = {
        planId,
        status: "active",
        autoRenew: true,
        save: async () => {},
    };
    const tenantUpdates = [];
    const receipts = [];
    const paymentUpserts = [];
    const stripeSubscription = {
        id: "sub_renewal_123",
        customer: "cus_renewal_123",
        status: "active",
        metadata: { tenantId, planId, billingCycle: "monthly" },
        current_period_start: 1_802_592_000,
        current_period_end: 1_805_184_000,
        cancel_at_period_end: false,
    };
    const event = {
        id: "evt_renewal_paid",
        type: "invoice.payment_succeeded",
        created: 1_802_592_100,
        data: {
            object: {
                id: "in_renewal_123",
                parent: {
                    subscription_details: {
                        subscription: "sub_renewal_123",
                    },
                },
                customer: "cus_renewal_123",
                amount_due: 1900,
                amount_paid: 1900,
                currency: "usd",
                status_transitions: { paid_at: 1_802_592_050 },
            },
        },
    };
    const dependencies = {
        event,
        stripe: {
            subscriptions: {
                retrieve: async (id) => {
                    assert.equal(id, stripeSubscription.id);
                    return stripeSubscription;
                },
            },
        },
        ...createTenantModels({ subscription, tenantUpdates }),
        eventModel: createEventModel(receipts),
        paymentModel: {
            findOneAndUpdate: async (...args) => paymentUpserts.push(args),
        },
    };

    await Promise.all([
        handleStripeWebhook(dependencies),
        handleStripeWebhook(dependencies),
    ]);

    assert.equal(subscription.status, "active");
    assert.equal(subscription.autoRenew, true);
    assert.equal(subscription.currentPeriodEnd.getTime(), 1_805_184_000_000);
    assert.deepEqual(tenantUpdates[0], [{ tenantId }, { plan: "starter" }]);
    assert.equal(paymentUpserts.length, 1);
    assert.deepEqual(paymentUpserts[0][0], { stripeInvoiceId: "in_renewal_123" });
    assert.equal(paymentUpserts[0][1].$set.status, "paid");
    assert.equal(paymentUpserts[0][1].$set.amountDue, 19);
    assert.equal(paymentUpserts[0][1].$set.amountPaid, 19);
    assert.equal(receipts.length, 1);
    assert.equal(receipts[0].status, "processed");
});

test("handles failed invoice events idempotently and marks tenant subscription past due", async () => {
    const tenantUpdates = [];
    const subscriptionCreates = [];
    const paymentUpserts = [];
    const eventReceipts = [];
    const billingNotices = [];
    const subscription = {
        id: "sub_test_123",
        customer: "cus_test_123",
        status: "active",
        metadata: {
            tenantId,
            planId,
            billingCycle: "monthly",
        },
        current_period_start: 1_800_000_000,
        current_period_end: 1_802_592_000,
        cancel_at_period_end: false,
    };
    const tenantConnection = {
        models: {
            Subscription: {
                findOne: async () => null,
                create: async (record) => {
                    subscriptionCreates.push(record);
                    return record;
                },
            },
        },
    };
    const eventModel = {
        ...createEventModel(eventReceipts),
    };
    const paymentModel = {
        findOneAndUpdate: async (filter, update) => {
            paymentUpserts.push({ filter, update });
        },
    };
    const stripe = {
        subscriptions: {
            retrieve: async () => ({ ...subscription }),
        },
    };
    const event = {
        id: "evt_invoice_failed",
        type: "invoice.payment_failed",
        created: 1_800_000_100,
        data: {
            object: {
                id: "in_test_123",
                subscription: "sub_test_123",
                customer: "cus_test_123",
                amount_due: 1234,
                currency: "usd",
                hosted_invoice_url: "https://invoice.stripe.test/123",
                invoice_pdf: "https://invoice.stripe.test/123.pdf",
            },
        },
    };

    const dependencies = {
        event,
        stripe,
        tenantModel: {
            findOne: () => ({
                lean: async () => ({ tenantId, databaseName: "tenant_one_db" }),
            }),
            updateOne: async (...args) => tenantUpdates.push(args),
        },
        subscriptionPlanModel: {
            findOne: () => ({
                lean: async () => ({
                    _id: planId,
                    slug: "professional",
                }),
            }),
        },
        tenantConnectionResolver: async () => tenantConnection,
        eventModel,
        paymentModel,
        billingNotice: async (notice) => billingNotices.push(notice),
    };

    await handleStripeWebhook(dependencies);
    await handleStripeWebhook(dependencies);

    assert.equal(subscriptionCreates.length, 1);
    assert.equal(subscriptionCreates[0].status, "past_due");
    assert.equal(subscriptionCreates[0].stripeSubscriptionId, "sub_test_123");
    assert.equal(subscriptionCreates[0].pastDueSince.getTime(), 1_800_000_100_000);
    assert.equal(tenantUpdates.length, 1);
    assert.deepEqual(tenantUpdates[0], [{ tenantId }, { plan: "professional" }]);
    assert.equal(paymentUpserts.length, 1);
    assert.deepEqual(paymentUpserts[0].filter, { stripeInvoiceId: "in_test_123" });
    assert.equal(paymentUpserts[0].update.$set.status, "failed");
    assert.equal(paymentUpserts[0].update.$set.amountDue, 12.34);
    assert.equal(paymentUpserts[0].update.$set.amountPaid, 0);
    assert.equal(eventReceipts.length, 1);
    assert.equal(billingNotices.length, 1);
    assert.equal(billingNotices[0].title, "Payment failed");
});

test("activates the tenant plan after a completed Stripe subscription checkout", async () => {
    const subscriptionCreates = [];
    const tenantUpdates = [];
    const receipts = [];
    const tenantConnection = {
        models: {
            Subscription: {
                findOne: async () => null,
                create: async (record) => subscriptionCreates.push(record),
            },
        },
    };
    const stripeSubscription = {
        id: "sub_checkout_123",
        customer: "cus_checkout_123",
        status: "active",
        metadata: { tenantId, planId, billingCycle: "yearly" },
        current_period_start: 1_800_000_000,
        current_period_end: 1_831_536_000,
        cancel_at_period_end: false,
    };

    await handleStripeWebhook({
        event: {
            id: "evt_checkout_completed",
            type: "checkout.session.completed",
            created: 1_800_000_100,
            data: {
                object: {
                    mode: "subscription",
                    subscription: stripeSubscription.id,
                },
            },
        },
        stripe: {
            subscriptions: {
                retrieve: async (subscriptionId) => {
                    assert.equal(subscriptionId, stripeSubscription.id);
                    return stripeSubscription;
                },
            },
        },
        tenantModel: {
            findOne: () => ({
                lean: async () => ({ tenantId, databaseName: "tenant_one_db" }),
            }),
            updateOne: async (...args) => tenantUpdates.push(args),
        },
        subscriptionPlanModel: {
            findOne: () => ({
                lean: async () => ({ _id: planId, slug: "professional" }),
            }),
        },
        tenantConnectionResolver: async () => tenantConnection,
        eventModel: createEventModel(receipts),
        paymentModel: {},
    });

    assert.equal(subscriptionCreates.length, 1);
    assert.equal(subscriptionCreates[0].status, "active");
    assert.equal(subscriptionCreates[0].billingCycle, "yearly");
    assert.equal(subscriptionCreates[0].stripeCustomerId, "cus_checkout_123");
    assert.deepEqual(tenantUpdates[0], [{ tenantId }, { plan: "professional" }]);
    assert.equal(receipts[0].eventId, "evt_checkout_completed");
    assert.equal(receipts[0].status, "processed");
});

test("verifies Stripe webhook signatures using the raw body before handling events", async () => {
    const rawBody = Buffer.from('{"id":"evt_signed","type":"example.event"}');
    const verified = [];
    const handled = [];
    const handler = createStripeWebhookHandler({
        webhookSecret: "whsec_test",
        getStripe: () => ({
            webhooks: {
                constructEvent: (body, signature, secret) => {
                    verified.push({ body, signature, secret });
                    return { id: "evt_signed", type: "example.event" };
                },
            },
        }),
        handleEvent: async ({ event }) => handled.push(event),
    });
    const response = {
        statusCode: null,
        payload: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(payload) {
            this.payload = payload;
            return this;
        },
    };

    await handler({
        headers: { "stripe-signature": "t=1,v1=signature" },
        body: rawBody,
    }, response);

    assert.deepEqual(verified, [{
        body: rawBody,
        signature: "t=1,v1=signature",
        secret: "whsec_test",
    }]);
    assert.deepEqual(handled, [{ id: "evt_signed", type: "example.event" }]);
    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.payload, { received: true });
});

test("rejects webhook requests without a raw body or Stripe signature", async () => {
    const handler = createStripeWebhookHandler({
        webhookSecret: "whsec_test",
        getStripe: () => {
            throw new Error("Stripe should not be called");
        },
    });

    await assert.rejects(
        handler({ headers: {}, body: {} }, {}),
        (error) => error.statusCode === 400 && error.code === "STRIPE_SIGNATURE_INVALID"
    );
});
