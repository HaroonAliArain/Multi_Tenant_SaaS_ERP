import assert from "node:assert/strict";
import test from "node:test";

import sendBillingNotice from "../../src/modules/subscriptions/services/sendBillingNotice.js";

const owner = {
    _id: { toString: () => "owner-1" },
    email: "owner@example.test",
    firstName: "Owner",
};

const createConnection = (owners = [owner]) => ({
    models: {
        User: {
            find: (filter) => {
                assert.deepEqual(filter, {
                    tenantId: "tenant-one",
                    role: "company_owner",
                    isActive: true,
                });
                return { select: async () => owners };
            },
        },
    },
});

test("creates an in-app billing notice and queues email when SMTP is configured", async () => {
    const notifications = [];
    const queuedBatches = [];
    const result = await sendBillingNotice({
        tenantId: "tenant-one",
        tenantConnection: createConnection(),
        title: "Payment failed",
        message: "Please update billing.",
        notificationService: async (notice) => notifications.push(notice),
        mailerConfigured: () => true,
        enqueueEmails: async (payload) => {
            queuedBatches.push(payload);
            return { queued: false, result: { sent: payload.emails.length } };
        },
    });

    assert.deepEqual(result, { notified: 1, emailed: 1 });
    assert.equal(notifications[0].userId, owner._id);
    assert.equal(notifications[0].type, "system");
    assert.equal(queuedBatches[0].emails[0].to, owner.email);
    assert.equal(queuedBatches[0].emails[0].subject, "Payment failed");
    assert.match(queuedBatches[0].emails[0].text, /update billing/i);
});

test("keeps in-app notices available and explicitly logs when SMTP is not configured", async () => {
    const notifications = [];
    const warnings = [];
    const result = await sendBillingNotice({
        tenantId: "tenant-one",
        tenantConnection: createConnection(),
        title: "Cancellation scheduled",
        message: "Your plan ends later.",
        notificationService: async (notice) => notifications.push(notice),
        mailerConfigured: () => false,
        loggerInstance: {
            warn: (...args) => warnings.push(args),
            error: () => {},
        },
    });

    assert.deepEqual(result, { notified: 1, emailed: 0 });
    assert.equal(notifications.length, 1);
    assert.equal(warnings.length, 1);
});

test("does not fail webhook notice handling when email queueing fails", async () => {
    const errors = [];
    const result = await sendBillingNotice({
        tenantId: "tenant-one",
        tenantConnection: createConnection(),
        title: "Subscription cancelled",
        message: "Your subscription has ended.",
        notificationService: async () => {},
        mailerConfigured: () => true,
        enqueueEmails: async () => {
            throw new Error("Queue unavailable");
        },
        loggerInstance: {
            warn: () => {},
            error: (...args) => errors.push(args),
        },
    });

    assert.deepEqual(result, { notified: 1, emailed: 0 });
    assert.equal(errors.length, 1);
});
