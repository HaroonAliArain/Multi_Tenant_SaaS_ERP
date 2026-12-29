import assert from "node:assert/strict";
import test from "node:test";

import createPlanLimitMiddleware from "../../src/core/middleware/planLimitMiddleware.js";

const tenantId = "tenant-plan-limit";
const config = {
    resourceName: "employees",
    limitField: "maxEmployees",
    modelName: "Employee",
    schema: {},
};

const createRequest = (countDocuments = async () => 2) => ({
    tenant: { plan: "starter" },
    tenantConnection: {
        models: {
            Employee: { countDocuments },
        },
    },
    user: { tenantId },
});

const createPlanModel = (plan, limitField = "maxEmployees") => ({
    findOne: (filter) => {
        assert.equal(filter.isActive, true);
        assert.ok(
            filter.slug === "starter"
            || (filter.slug instanceof RegExp && filter.slug.test("starter") && filter.slug.test("starter-yearly"))
        );
        return {
            select: (selection) => {
                assert.equal(selection, `limits.${limitField}`);
                // Exact slug lookup can miss; yearly-compatible regex lookup returns the plan fixture.
                const isExact = filter.slug === "starter";
                return { lean: async () => (isExact ? null : plan) };
            },
        };
    },
});

test("allows creation while the tenant is below its employee limit", async () => {
    const middleware = createPlanLimitMiddleware(
        config,
        createPlanModel({ limits: { maxEmployees: 3 } })
    );
    const request = createRequest(async (filter) => {
        assert.deepEqual(filter, { tenantId });
        return 2;
    });
    let nextCalled = false;

    await middleware(request, {}, () => {
        nextCalled = true;
    });

    assert.equal(nextCalled, true);
});

test("rejects creation when the tenant has reached its employee limit", async () => {
    const middleware = createPlanLimitMiddleware(
        config,
        createPlanModel({ limits: { maxEmployees: 2 } })
    );

    await assert.rejects(
        middleware(createRequest(async () => 2), {}, () => {}),
        (error) => error.statusCode === 403
            && error.code === "SUBSCRIPTION_LIMIT_REACHED"
            && error.errors.currentCount === 2
    );
});

test("enforces the project limit using only the authenticated tenant's project count", async () => {
    const projectId = "tenant-with-projects";
    const middleware = createPlanLimitMiddleware({
        resourceName: "projects",
        limitField: "maxProjects",
        modelName: "Project",
        schema: {},
    }, createPlanModel({ limits: { maxProjects: 3 } }, "maxProjects"));
    const request = {
        tenant: { plan: "starter" },
        tenantConnection: {
            models: {
                Project: {
                    countDocuments: async (filter) => {
                        assert.deepEqual(filter, { tenantId: projectId });
                        return 3;
                    },
                },
            },
        },
        user: { tenantId: projectId },
    };

    await assert.rejects(
        middleware(request, {}, () => {}),
        (error) => error.code === "SUBSCRIPTION_LIMIT_REACHED"
            && error.errors.resource === "projects"
            && error.errors.limit === 3
    );
});

test("uses each request's tenant ID when counting quota usage", async () => {
    const countsByTenant = new Map([
        ["tenant-under-limit", 1],
        ["tenant-at-limit", 2],
    ]);
    const middleware = createPlanLimitMiddleware(
        config,
        createPlanModel({ limits: { maxEmployees: 2 } })
    );
    const createTenantRequest = (tenantId) => ({
        tenant: { plan: "starter" },
        tenantConnection: {
            models: {
                Employee: {
                    countDocuments: async (filter) => {
                        assert.deepEqual(filter, { tenantId });
                        return countsByTenant.get(filter.tenantId);
                    },
                },
            },
        },
        user: { tenantId },
    });
    let allowedNextCalled = false;

    await middleware(createTenantRequest("tenant-under-limit"), {}, () => {
        allowedNextCalled = true;
    });
    assert.equal(allowedNextCalled, true);

    await assert.rejects(
        middleware(createTenantRequest("tenant-at-limit"), {}, () => {}),
        (error) => error.code === "SUBSCRIPTION_LIMIT_REACHED"
            && error.errors.currentCount === 2
    );
});

test("treats an unset employee limit as unlimited", async () => {
    const middleware = createPlanLimitMiddleware(
        config,
        createPlanModel({ limits: { maxEmployees: null } })
    );
    let countCalled = false;
    let nextCalled = false;
    const request = createRequest(async () => {
        countCalled = true;
        return 100;
    });

    await middleware(request, {}, () => {
        nextCalled = true;
    });

    assert.equal(countCalled, false);
    assert.equal(nextCalled, true);
});

test("fails explicitly when the tenant plan has no active plan record", async () => {
    const middleware = createPlanLimitMiddleware(config, createPlanModel(null));

    await assert.rejects(
        middleware(createRequest(), {}, () => {}),
        (error) => error.statusCode === 503
            && error.code === "SUBSCRIPTION_PLAN_UNAVAILABLE"
    );
});
