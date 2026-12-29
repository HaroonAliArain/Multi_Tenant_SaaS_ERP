import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import test from "node:test";

process.env.MONGODB_URI ||= "mongodb://127.0.0.1/test";
process.env.JWT_ACCESS_SECRET ||= "test-access-secret-with-at-least-32-characters";
process.env.JWT_REFRESH_SECRET ||= "test-refresh-secret-with-at-least-32-characters";

const { default: authMiddleware } = await import("../../src/core/middleware/authMiddleware.js");
const { default: roleMiddleware } = await import("../../src/core/middleware/roleMiddleware.js");
const { default: getEmployee } = await import("../../src/modules/employees/services/getEmployeeService.js");
const { default: env } = await import("../../src/config/env.js");

const createResponse = () => ({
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
});

const invokeMiddleware = (middleware, req) => new Promise((resolve, reject) => {
    middleware(req, createResponse(), (error) => {
        if (error) {
            reject(error);
            return;
        }
        resolve();
    });
});

test("rejects missing, malformed, and expired access tokens", async () => {
    const requests = [
        { headers: {} },
        { headers: { authorization: "Basic invalid" } },
        {
            headers: {
                authorization: `Bearer ${jwt.sign(
                    { userId: "user-1", tenantId: "tenant-one", role: "company_owner" },
                    env.jwtAccessSecret,
                    { expiresIn: -1 }
                )}`,
            },
        },
    ];

    for (const req of requests) {
        await assert.rejects(
            invokeMiddleware(authMiddleware, req),
            (error) => error.statusCode === 401 && error.code === "UNAUTHORIZED"
        );
    }
});

test("attaches claims from a valid access token", async () => {
    const claims = {
        userId: "user-1",
        tenantId: "tenant-one",
        role: "company_owner",
    };
    const req = {
        headers: {
            authorization: `Bearer ${jwt.sign(claims, env.jwtAccessSecret, { expiresIn: "1m" })}`,
        },
    };

    await invokeMiddleware(authMiddleware, req);

    assert.equal(req.user.userId, claims.userId);
    assert.equal(req.user.tenantId, claims.tenantId);
    assert.equal(req.user.role, claims.role);
});

test("rejects unauthenticated or disallowed roles and permits explicitly allowed roles", async () => {
    const ownerOnly = roleMiddleware("company_owner");

    await assert.rejects(
        invokeMiddleware(ownerOnly, {}),
        (error) => error.statusCode === 401 && error.code === "UNAUTHORIZED"
    );
    await assert.rejects(
        invokeMiddleware(ownerOnly, { user: { role: "hr_manager" } }),
        (error) => error.statusCode === 403 && error.code === "FORBIDDEN"
    );
    await assert.rejects(
        invokeMiddleware(ownerOnly, { user: { userId: "user-1" } }),
        (error) => error.statusCode === 403 && error.code === "FORBIDDEN"
    );
    await invokeMiddleware(ownerOnly, { user: { role: "company_owner" } });
});

test("scopes employee lookup to the authenticated tenant and returns not found for another tenant", async () => {
    const employeeId = "507f1f77bcf86cd799439011";
    const tenantId = "tenant-one";
    const filters = [];
    const connection = {
        models: {
            Employee: {
                findOne(filter) {
                    filters.push(filter);
                    return { lean: async () => null };
                },
            },
        },
    };

    await assert.rejects(
        getEmployee({ tenantConnection: connection, tenantId, employeeId }),
        (error) => error.statusCode === 404 && error.code === "NOT_FOUND"
    );

    assert.deepEqual(filters, [{ _id: employeeId, tenantId }]);
});

test("rejects invalid employee IDs before querying the tenant database", async () => {
    let queryCount = 0;
    const connection = {
        models: {
            Employee: {
                findOne() {
                    queryCount += 1;
                    return { lean: async () => null };
                },
            },
        },
    };

    await assert.rejects(
        getEmployee({
            tenantConnection: connection,
            tenantId: "tenant-one",
            employeeId: "not-an-object-id",
        }),
        (error) => error.statusCode === 400 && error.code === "VALIDATION_ERROR"
    );

    assert.equal(queryCount, 0);
});
