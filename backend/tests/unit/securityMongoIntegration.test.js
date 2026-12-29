import assert from "node:assert/strict";
import { once } from "node:events";
import crypto from "node:crypto";
import test from "node:test";

const testMongoUri = process.env.MONGODB_TEST_URI;

test("isolates employee access across real tenant databases over HTTP", {
    skip: !testMongoUri && "Set MONGODB_TEST_URI to a local test-only MongoDB database",
}, async () => {
    const parsedUri = new URL(testMongoUri);
    const localHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);
    const databaseName = decodeURIComponent(parsedUri.pathname.replace(/^\/+/, ""));

    assert.ok(
        localHosts.has(parsedUri.hostname),
        "MONGODB_TEST_URI must point to localhost, 127.0.0.1, or ::1"
    );
    assert.match(
        databaseName,
        /test/i,
        "MONGODB_TEST_URI database name must include 'test'"
    );

    process.env.MONGODB_URI = testMongoUri;
    process.env.JWT_ACCESS_SECRET ||= "test-access-secret-with-at-least-32-characters";
    process.env.JWT_REFRESH_SECRET ||= "test-refresh-secret-with-at-least-32-characters";

    const [{ default: mongoose }, { default: express }, { default: app }, { default: Tenant },
        { getTenantConnection, closeTenantConnection }, { employeeSchema }, { generateAccessToken }] =
        await Promise.all([
            import("mongoose"),
            import("express"),
            import("../../src/app.js"),
            import("../../src/modules/tenant/models/tenantModel.js"),
            import("../../src/config/tenantDb.js"),
            import("../../src/modules/employees/models/employeeModel.js"),
            import("../../src/core/utils/jwt.js"),
        ]);

    const suffix = crypto.randomUUID().replaceAll("-", "");
    const tenantA = {
        tenantId: `integration-a-${suffix}`,
        companyName: "Integration Tenant A",
        slug: `integration-a-${suffix}`,
        databaseName: `tenant_test_a_${suffix}`,
        status: "active",
        plan: "free",
    };
    const tenantB = {
        tenantId: `integration-b-${suffix}`,
        companyName: "Integration Tenant B",
        slug: `integration-b-${suffix}`,
        databaseName: `tenant_test_b_${suffix}`,
        status: "active",
        plan: "free",
    };
    const employeeAId = new mongoose.Types.ObjectId();
    const employeeBId = new mongoose.Types.ObjectId();
    let server;
    let connectionA;
    let connectionB;

    try {
        await mongoose.connect(testMongoUri, { serverSelectionTimeoutMS: 5000 });
        await Tenant.create([tenantA, tenantB]);

        connectionA = await getTenantConnection(tenantA.databaseName);
        connectionB = await getTenantConnection(tenantB.databaseName);
        const EmployeeA = connectionA.models.Employee
            || connectionA.model("Employee", employeeSchema);
        const EmployeeB = connectionB.models.Employee
            || connectionB.model("Employee", employeeSchema);
        const sharedFields = {
            userId: new mongoose.Types.ObjectId(),
            departmentId: new mongoose.Types.ObjectId(),
            designationId: new mongoose.Types.ObjectId(),
            joiningDate: new Date("2025-01-01T00:00:00.000Z"),
            salary: 1000,
            salaryType: "monthly",
            employmentType: "full_time",
            status: "active",
        };

        await Promise.all([
            EmployeeA.create({
                ...sharedFields,
                _id: employeeAId,
                tenantId: tenantA.tenantId,
                employeeCode: "TENANT-A-EMPLOYEE",
            }),
            EmployeeB.create({
                ...sharedFields,
                _id: employeeBId,
                tenantId: tenantB.tenantId,
                employeeCode: "TENANT-B-EMPLOYEE",
            }),
        ]);

        server = app.listen(0, "127.0.0.1");
        await once(server, "listening");
        const baseUrl = `http://127.0.0.1:${server.address().port}`;
        const token = generateAccessToken({
            userId: new mongoose.Types.ObjectId().toString(),
            tenantId: tenantA.tenantId,
            role: "company_owner",
        });

        const ownResponse = await fetch(`${baseUrl}/api/employees/${employeeAId}`, {
            headers: { authorization: `Bearer ${token}` },
        });
        const ownBody = await ownResponse.json();
        assert.equal(ownResponse.status, 200);
        assert.equal(ownBody.data.tenantId, tenantA.tenantId);
        assert.equal(ownBody.data.employeeCode, "TENANT-A-EMPLOYEE");

        const otherTenantResponse = await fetch(`${baseUrl}/api/employees/${employeeBId}`, {
            headers: { authorization: `Bearer ${token}` },
        });
        const otherTenantBody = await otherTenantResponse.json();
        assert.equal(otherTenantResponse.status, 404);
        assert.equal(otherTenantBody.code, "NOT_FOUND");

        const unknownTenantResponse = await fetch(`${baseUrl}/api/employees/${employeeAId}`, {
            headers: {
                authorization: `Bearer ${generateAccessToken({
                    userId: new mongoose.Types.ObjectId().toString(),
                    tenantId: `unknown-${suffix}`,
                    role: "company_owner",
                })}`,
            },
        });
        assert.equal(unknownTenantResponse.status, 404);
        assert.equal((await unknownTenantResponse.json()).code, "NOT_FOUND");
    } finally {
        if (server?.listening) {
            server.close();
            await once(server, "close");
        }
        if (connectionA) {
            await connectionA.dropDatabase();
        }
        if (connectionB) {
            await connectionB.dropDatabase();
        }
        await Promise.all([
            closeTenantConnection(tenantA.databaseName),
            closeTenantConnection(tenantB.databaseName),
        ]);
        if (mongoose.connection.readyState) {
            await Tenant.deleteMany({
                tenantId: { $in: [tenantA.tenantId, tenantB.tenantId] },
            });
            await mongoose.disconnect();
        }
    }
});
