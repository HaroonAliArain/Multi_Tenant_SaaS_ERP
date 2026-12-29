import assert from "node:assert/strict";
import crypto from "node:crypto";
import { once } from "node:events";
import express from "express";
import test, { after, before } from "node:test";
import mongoose from "mongoose";

process.env.MONGODB_URI ||= "mongodb://127.0.0.1/test";
process.env.JWT_ACCESS_SECRET ||= "test-access-secret-with-at-least-32-characters";
process.env.JWT_REFRESH_SECRET ||= "test-refresh-secret-with-at-least-32-characters";

const { default: authMiddleware } = await import("../../src/core/middleware/authMiddleware.js");
const { default: tenantContextMiddleware } = await import("../../src/core/middleware/tenantContextMiddleware.js");
const { default: roleMiddleware } = await import("../../src/core/middleware/roleMiddleware.js");
const { default: errorMiddleware } = await import("../../src/core/middleware/errorMiddleware.js");
const { default: getEmployeeController } = await import("../../src/modules/employees/controllers/getEmployeeController.js");
const Tenant = (await import("../../src/modules/tenant/models/tenantModel.js")).default;
const { closeTenantConnection } = await import("../../src/config/tenantDb.js");
const { generateAccessToken } = await import("../../src/core/utils/jwt.js");

const tenantA = "tenant-a";
const tenantB = "tenant-b";
const employeeAId = "507f1f77bcf86cd799439011";
const employeeBId = "507f1f77bcf86cd799439012";
const databaseA = `test_security_a_${crypto.randomUUID().replaceAll("-", "")}`;
const databaseB = `test_security_b_${crypto.randomUUID().replaceAll("-", "")}`;
const tenantAQueries = [];
const tenantBQueries = [];
const tenants = new Map([
    [tenantA, { tenantId: tenantA, databaseName: databaseA, status: "active", plan: "free" }],
    [tenantB, { tenantId: tenantB, databaseName: databaseB, status: "active", plan: "free" }],
]);
const employeeConnections = new Map([
    [databaseA, { tenantId: tenantA, employeeId: employeeAId, queries: tenantAQueries }],
    [databaseB, { tenantId: tenantB, employeeId: employeeBId, queries: tenantBQueries }],
]);
let originalFindOne;
let originalCreateConnection;

const createEmployeeConnection = (fixture) => {
    const connection = {
        readyState: 1,
        models: {},
        asPromise: async () => connection,
        close: async () => {
            connection.readyState = 0;
        },
        model(name) {
            if (name === "Subscription") {
                const model = {
                    findOne: () => ({ lean: async () => null }),
                };
                connection.models[name] = model;
                return model;
            }

            if (name !== "Employee") {
                throw new Error(`Unexpected tenant model requested by test: ${name}`);
            }

            const model = {
                findOne(filter) {
                    fixture.queries.push(filter);
                    return {
                        lean: async () => filter._id === fixture.employeeId
                            && filter.tenantId === fixture.tenantId
                            ? {
                                _id: fixture.employeeId,
                                tenantId: fixture.tenantId,
                                userId: "507f1f77bcf86cd799439099",
                                employeeCode: `${fixture.tenantId}-employee`,
                            }
                            : null,
                    };
                },
            };
            connection.models[name] = model;
            return model;
        },
    };

    return connection;
};

const app = express();
app.get("/employees/:id", authMiddleware, tenantContextMiddleware, getEmployeeController);
app.post(
    "/billing/checkout",
    authMiddleware,
    tenantContextMiddleware,
    roleMiddleware("company_owner"),
    (req, res) => res.status(201).json({ success: true })
);
app.use(errorMiddleware);

let server;
let baseUrl;

before(async () => {
    originalFindOne = Tenant.findOne;
    originalCreateConnection = mongoose.createConnection;
    Tenant.findOne = async ({ tenantId }) => tenants.get(tenantId) || null;
    mongoose.createConnection = (uri, options) => {
        const fixture = employeeConnections.get(options.dbName);
        if (!fixture) {
            throw new Error(`Unexpected tenant database requested: ${options.dbName}`);
        }
        return createEmployeeConnection(fixture);
    };

    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
    if (server?.listening) {
        server.close();
        await once(server, "close");
    }
    await Promise.all([
        closeTenantConnection(databaseA),
        closeTenantConnection(databaseB),
    ]);
    Tenant.findOne = originalFindOne;
    mongoose.createConnection = originalCreateConnection;
});

const createToken = (tenantId, role = "company_owner") => generateAccessToken({
    userId: `user-${tenantId}`,
    tenantId,
    role,
});

test("HTTP employee lookup returns the tenant's own record and hides another tenant's record", async () => {
    const token = createToken(tenantA);
    const ownResponse = await fetch(`${baseUrl}/employees/${employeeAId}`, {
        headers: { authorization: `Bearer ${token}` },
    });
    const ownBody = await ownResponse.json();

    assert.equal(ownResponse.status, 200);
    assert.equal(ownBody.data.tenantId, tenantA);
    assert.equal(ownBody.data.employeeId, employeeAId);

    const otherTenantResponse = await fetch(`${baseUrl}/employees/${employeeBId}`, {
        headers: { authorization: `Bearer ${token}` },
    });
    const otherTenantBody = await otherTenantResponse.json();

    assert.equal(otherTenantResponse.status, 404);
    assert.equal(otherTenantBody.code, "NOT_FOUND");
    assert.deepEqual(tenantAQueries, [
        { _id: employeeAId, tenantId: tenantA },
        { _id: employeeBId, tenantId: tenantA },
    ]);
    assert.deepEqual(tenantBQueries, []);
});

test("HTTP billing checkout route rejects non-owner roles and permits company owners", async () => {
    const deniedResponse = await fetch(`${baseUrl}/billing/checkout`, {
        method: "POST",
        headers: {
            authorization: `Bearer ${createToken(tenantA, "hr_manager")}`,
        },
    });

    assert.equal(deniedResponse.status, 403);
    assert.equal((await deniedResponse.json()).code, "FORBIDDEN");

    const allowedResponse = await fetch(`${baseUrl}/billing/checkout`, {
        method: "POST",
        headers: {
            authorization: `Bearer ${createToken(tenantA, "company_owner")}`,
        },
    });

    assert.equal(allowedResponse.status, 201);
    assert.equal((await allowedResponse.json()).success, true);
});

test("HTTP protected routes reject requests without an access token", async () => {
    const response = await fetch(`${baseUrl}/employees/${employeeAId}`);

    assert.equal(response.status, 401);
    assert.equal((await response.json()).code, "UNAUTHORIZED");
});

test("HTTP tenant middleware rejects unknown and inactive tenants before database access", async () => {
    const unknownResponse = await fetch(`${baseUrl}/employees/${employeeAId}`, {
        headers: { authorization: `Bearer ${createToken("tenant-unknown")}` },
    });
    assert.equal(unknownResponse.status, 404);
    assert.equal((await unknownResponse.json()).code, "NOT_FOUND");

    tenants.set("tenant-suspended", {
        tenantId: "tenant-suspended",
        databaseName: "test_security_suspended",
        status: "suspended",
    });
    const suspendedResponse = await fetch(`${baseUrl}/employees/${employeeAId}`, {
        headers: { authorization: `Bearer ${createToken("tenant-suspended")}` },
    });
    assert.equal(suspendedResponse.status, 403);
    assert.equal((await suspendedResponse.json()).code, "FORBIDDEN");
    assert.equal(employeeConnections.has("test_security_suspended"), false);
});
