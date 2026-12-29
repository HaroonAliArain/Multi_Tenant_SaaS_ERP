import assert from "node:assert/strict";
import test from "node:test";

process.env.MONGODB_URI ||= "mongodb://127.0.0.1/queue-producers-tests";
process.env.JWT_ACCESS_SECRET ||= "test-jwt-access-secret-32-chars-long";
process.env.JWT_REFRESH_SECRET ||= "test-jwt-refresh-secret-32-chars-long";

const {
    canUseBullmq,
    enqueuePayrollRun,
    enqueueNotificationEmails,
    enqueueAiAnalytics,
} = await import("../../src/jobs/queueProducers.js");

const withBullmqDisabled = async (fn) => {
    const previous = {
        ENABLE_BULLMQ: process.env.ENABLE_BULLMQ,
        ENABLE_BULLMQ_WORKERS: process.env.ENABLE_BULLMQ_WORKERS,
    };
    delete process.env.ENABLE_BULLMQ;
    delete process.env.ENABLE_BULLMQ_WORKERS;
    try {
        return await fn();
    } finally {
        if (previous.ENABLE_BULLMQ === undefined) delete process.env.ENABLE_BULLMQ;
        else process.env.ENABLE_BULLMQ = previous.ENABLE_BULLMQ;
        if (previous.ENABLE_BULLMQ_WORKERS === undefined) delete process.env.ENABLE_BULLMQ_WORKERS;
        else process.env.ENABLE_BULLMQ_WORKERS = previous.ENABLE_BULLMQ_WORKERS;
    }
};

test("queue producers report BullMQ as disabled without enable flags", async () => {
    await withBullmqDisabled(() => {
        assert.equal(canUseBullmq(), false);
    });
});

test("queue producer helpers are exported for payroll, notifications, and AI", () => {
    assert.equal(typeof enqueuePayrollRun, "function");
    assert.equal(typeof enqueueNotificationEmails, "function");
    assert.equal(typeof enqueueAiAnalytics, "function");
});

test("enqueueNotificationEmails processes empty batches inline when BullMQ is disabled", async () => {
    await withBullmqDisabled(async () => {
        const outcome = await enqueueNotificationEmails({ emails: [] });
        assert.equal(outcome.queued, false);
        assert.equal(outcome.mode, "inline");
        assert.equal(outcome.result.sent, 0);
    });
});
