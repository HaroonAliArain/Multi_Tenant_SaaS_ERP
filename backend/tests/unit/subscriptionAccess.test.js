import assert from "node:assert/strict";
import test from "node:test";

import subscriptionAccessMiddleware, {
    PAST_DUE_GRACE_PERIOD_MS,
} from "../../src/core/middleware/subscriptionAccessMiddleware.js";

const now = new Date("2026-10-23T00:00:00.000Z");
const tenantId = "tenant-subscription-access";

const createRequest = ({
    plan = "starter",
    status = "active",
    subscription,
    path = "/api/employees",
    role = "company_owner",
} = {}) => {
    let queryCount = 0;
    return {
        req: {
            originalUrl: path,
            user: { tenantId, role },
            tenant: { plan },
            tenantConnection: {
                models: {
                    Subscription: {
                        findOne: (filter) => {
                            queryCount += 1;
                            assert.deepEqual(filter, { tenantId });
                            return { lean: async () => subscription ?? (status ? { status } : null) };
                        },
                        findOneAndUpdate: async () => null,
                    },
                },
            },
        },
        get queryCount() {
            return queryCount;
        },
    };
};

const runMiddleware = (request, middleware = subscriptionAccessMiddleware({
    now: () => now,
})) => new Promise((resolve, reject) => {
    Promise.resolve(middleware(request, {}, (error) => {
        if (error) {
            reject(error);
            return;
        }
        resolve();
    })).catch(reject);
});

test("allows a free tenant without a subscription record", async () => {
    const request = createRequest({ plan: "free", status: null });

    await runMiddleware(request.req);

    assert.equal(request.queryCount, 1);
});

test("allows active and trialing paid subscriptions", async () => {
    for (const status of ["active", "trialing"]) {
        await runMiddleware(createRequest({ status }).req);
    }
});

test("allows a cancellation scheduled through the paid period and blocks it after period end", async () => {
    const scheduledSubscription = {
        status: "active",
        endDate: new Date(now.getTime() + 1000),
    };
    await runMiddleware(createRequest({ subscription: scheduledSubscription }).req);

    const expiredSubscription = {
        status: "active",
        endDate: new Date(now.getTime() - 1),
    };
    await assert.rejects(
        runMiddleware(createRequest({ subscription: expiredSubscription }).req),
        (error) => error.statusCode === 403
            && error.code === "SUBSCRIPTION_ACCESS_RESTRICTED"
    );
});

test("allows past-due access during the three-day grace period", async () => {
    const request = createRequest({
        subscription: {
            status: "past_due",
            pastDueSince: new Date(now.getTime() - PAST_DUE_GRACE_PERIOD_MS + 1000),
        },
    });

    await runMiddleware(request.req);
});

test("restricts past-due access at and after the grace-period boundary", async () => {
    for (const elapsedMs of [PAST_DUE_GRACE_PERIOD_MS, PAST_DUE_GRACE_PERIOD_MS + 1]) {
        const request = createRequest({
            subscription: {
                status: "past_due",
                pastDueSince: new Date(now.getTime() - elapsedMs),
            },
        });
        await assert.rejects(
            runMiddleware(request.req),
            (error) => error.statusCode === 403
                && error.code === "SUBSCRIPTION_ACCESS_RESTRICTED"
        );
    }
});

test("sends the grace-expired notice once before restricting past-due access", async () => {
    const notices = [];
    const subscription = {
        status: "past_due",
        pastDueSince: new Date(now.getTime() - PAST_DUE_GRACE_PERIOD_MS - 1),
    };
    let noticeClaimed = false;
    const request = createRequest({ subscription });
    request.req.tenantConnection.models.Subscription.findOneAndUpdate = async (filter, update) => {
        assert.deepEqual(filter, {
            tenantId,
            status: "past_due",
            gracePeriodNoticeSentAt: null,
        });
        assert.ok(update.$set.gracePeriodNoticeSentAt instanceof Date);
        noticeClaimed = true;
        return subscription;
    };

    await assert.rejects(
        runMiddleware(request.req, subscriptionAccessMiddleware({
            now: () => now,
            billingNotice: async (notice) => notices.push(notice),
            loggerInstance: { error: () => {} },
        })),
        (error) => error.code === "SUBSCRIPTION_ACCESS_RESTRICTED"
    );

    assert.equal(noticeClaimed, true);
    assert.equal(notices.length, 1);
    assert.equal(notices[0].title, "Subscription grace period ended");
});

test("uses subscription update time as the past-due grace fallback", async () => {
    const request = createRequest({
        subscription: {
            status: "past_due",
            updatedAt: new Date(now.getTime() - PAST_DUE_GRACE_PERIOD_MS - 1),
        },
    });

    await assert.rejects(
        runMiddleware(request.req),
        (error) => error.code === "SUBSCRIPTION_ACCESS_RESTRICTED"
    );
});

test("restricts cancelled and expired tenants even after they are downgraded to free", async () => {
    for (const status of ["cancelled", "expired"]) {
        const request = createRequest({
            plan: "free",
            subscription: { status },
        });

        await assert.rejects(
            runMiddleware(request.req),
            (error) => error.statusCode === 403
                && error.code === "SUBSCRIPTION_ACCESS_RESTRICTED"
        );
    }
});

test("leaves billing, subscription, auth, recovery, and super-admin access available", async () => {
    for (const path of ["/api/auth/me", "/api/auth/forgot-password", "/api/subscriptions/current"]) {
        const request = createRequest({
            subscription: { status: "cancelled" },
            path,
        });
        await runMiddleware(request.req);
        assert.equal(request.queryCount, 0);
    }

    const adminRequest = createRequest({
        subscription: { status: "cancelled" },
        role: "super_admin",
    });
    await runMiddleware(adminRequest.req);
    assert.equal(adminRequest.queryCount, 0);
});

test("fails closed when a paid tenant has no subscription record", async () => {
    const request = createRequest({ status: null });

    await assert.rejects(
        runMiddleware(request.req),
        (error) => error.statusCode === 503
            && error.code === "SUBSCRIPTION_STATE_UNAVAILABLE"
    );
});
