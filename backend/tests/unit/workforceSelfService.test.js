import assert from "node:assert/strict";
import test from "node:test";

process.env.MONGODB_URI ||= "mongodb://127.0.0.1/workforce-unit-tests";
process.env.JWT_ACCESS_SECRET ||= "workforce-test-access-secret-at-least-32";
process.env.JWT_REFRESH_SECRET ||= "workforce-test-refresh-secret-at-least-32";

const { default: getMyEmployeeService } = await import("../../src/modules/employees/services/getMyEmployeeService.js");
const { default: updateMyEmployeeService } = await import("../../src/modules/employees/services/updateMyEmployeeService.js");
const { default: updateMyEmployeeValidator } = await import("../../src/modules/employees/validators/updateMyEmployeeValidator.js");
const { default: checkInService } = await import("../../src/modules/attendance/services/checkInService.js");
const { default: checkOutService } = await import("../../src/modules/attendance/services/checkOutService.js");
const { default: getLeavesService } = await import("../../src/modules/leaves/services/getLeavesService.js");
const { default: cancelLeaveService } = await import("../../src/modules/leaves/services/cancelLeaveService.js");
const { default: getPayrollsService } = await import("../../src/modules/payroll/services/getPayrollsService.js");
const { default: getPayrollService } = await import("../../src/modules/payroll/services/getPayrollService.js");
const { default: employeeRoutes } = await import("../../src/modules/employees/routes/employeeRoutes.js");
const { default: attendanceRoutes } = await import("../../src/modules/attendance/routes/attendanceRoutes.js");
const { default: leaveRoutes } = await import("../../src/modules/leaves/routes/leaveRoutes.js");

const tenantId = "tenant-workforce-test";
const userId = "507f1f77bcf86cd799439011";
const employeeId = "507f1f77bcf86cd799439012";
const leaveId = "507f1f77bcf86cd799439013";
const employee = {
    _id: employeeId,
    userId,
    tenantId,
    status: "active",
    phone: "555-0100",
    profilePhoto: "",
    departmentId: "507f1f77bcf86cd799439014",
    designationId: "507f1f77bcf86cd799439015",
    employeeCode: "EMP-001",
    joiningDate: new Date("2025-01-01T00:00:00.000Z"),
    employmentType: "full_time",
    salary: 100000,
    address: "Private address",
    emergencyContact: { name: "Private contact" },
    documents: ["private-document"],
};

test("self profile lookup is tenant/user scoped and excludes private fields", async () => {
    let query;
    const connection = {
        models: {
            Employee: {
                findOne: (filter) => {
                    query = filter;
                    return { lean: async () => employee };
                },
            },
        },
    };

    const result = await getMyEmployeeService({
        tenantId,
        tenantConnection: connection,
        userId,
    });

    assert.deepEqual(query, { tenantId, userId });
    assert.equal(result.employeeId, employeeId);
    for (const field of ["salary", "address", "emergencyContact", "documents", "tenantId", "userId"]) {
        assert.equal(Object.hasOwn(result, field), false);
    }
});

test("self profile updates only safe editable fields and rejects extra fields at validation", async () => {
    const updatedEmployee = { ...employee, save: async () => {} };
    const connection = {
        models: {
            Employee: {
                findOne: async (filter) => {
                    assert.deepEqual(filter, { tenantId, userId });
                    return updatedEmployee;
                },
            },
        },
    };

    const result = await updateMyEmployeeService({
        tenantId,
        tenantConnection: connection,
        userId,
        data: { phone: "555-0101", salary: 1 },
    });

    assert.equal(updatedEmployee.phone, "555-0101");
    assert.equal(updatedEmployee.salary, 100000);
    assert.equal(Object.hasOwn(result, "salary"), false);
    assert.throws(() => updateMyEmployeeValidator.parse({ salary: 1 }), /Unrecognized key/);
});

test("check-in creates an attendance record for the authenticated employee only", async () => {
    let employeeQuery;
    let attendanceQuery;
    let created;
    const connection = {
        models: {
            Employee: {
                findOne: async (filter) => {
                    employeeQuery = filter;
                    return employee;
                },
            },
            Attendance: {
                findOne: async (filter) => {
                    attendanceQuery = filter;
                    return null;
                },
                create: async (record) => {
                    created = { _id: "attendance-id", ...record };
                    return created;
                },
            },
        },
    };
    const now = new Date("2026-10-24T08:30:00.000Z");

    const result = await checkInService({
        tenantId,
        tenantConnection: connection,
        userId,
        now,
    });

    assert.deepEqual(employeeQuery, { tenantId, userId });
    assert.deepEqual(attendanceQuery, {
        tenantId,
        employeeId,
        date: new Date("2026-10-24T00:00:00.000Z"),
    });
    assert.equal(created.checkIn.getTime(), now.getTime());
    assert.equal(created.status, "present");
    assert.equal(result.employeeId, employeeId);
});

test("check-out computes hours for the authenticated employee's open attendance", async () => {
    let attendanceQuery;
    const record = {
        _id: "attendance-id",
        tenantId,
        employeeId,
        date: new Date("2026-10-24T00:00:00.000Z"),
        checkIn: new Date("2026-10-24T08:00:00.000Z"),
        checkOut: null,
        totalHours: 0,
        status: "present",
        save: async () => {},
    };
    const connection = {
        models: {
            Employee: { findOne: async () => employee },
            Attendance: {
                findOne: async (filter) => {
                    attendanceQuery = filter;
                    return record;
                },
                findOneAndUpdate: async (filter, update) => {
                    assert.deepEqual(filter, {
                        _id: "attendance-id",
                        tenantId,
                        employeeId,
                        checkOut: null,
                    });
                    record.checkOut = update.$set.checkOut;
                    record.totalHours = update.$set.totalHours;
                    return record;
                },
            },
        },
    };

    const result = await checkOutService({
        tenantId,
        tenantConnection: connection,
        userId,
        now: new Date("2026-10-24T16:15:00.000Z"),
    });

    assert.deepEqual(attendanceQuery, {
        tenantId,
        employeeId,
        date: new Date("2026-10-24T00:00:00.000Z"),
    });
    assert.equal(record.totalHours, 8.25);
    assert.equal(result.checkOut.toISOString(), "2026-10-24T16:15:00.000Z");
});

test("employee leave queries are forced to the authenticated employee", async () => {
    let employeeQuery;
    let leaveQuery;
    const connection = {
        models: {
            Employee: {
                findOne: (filter) => {
                    employeeQuery = filter;
                    return { lean: async () => employee };
                },
            },
            Leave: {
                find: (filter) => {
                    leaveQuery = filter;
                    return { sort: async () => [] };
                },
            },
        },
    };

    const result = await getLeavesService({
        tenantId,
        tenantConnection: connection,
        userId,
        employeeId: "507f1f77bcf86cd799439099",
    });

    assert.deepEqual(employeeQuery, { tenantId, userId });
    assert.deepEqual(leaveQuery, { tenantId, employeeId });
    assert.deepEqual(result, []);
});

test("employee cancellation is scoped to their own tenant leave", async () => {
    let leaveQuery;
    const connection = {
        models: {
            Employee: {
                findOne: (filter) => {
                    assert.deepEqual(filter, { tenantId, userId });
                    return { lean: async () => employee };
                },
            },
            Leave: {
                findOne: async (filter) => {
                    leaveQuery = filter;
                    return null;
                },
            },
        },
    };

    await assert.rejects(
        cancelLeaveService({ tenantId, tenantConnection: connection, leaveId, userId }),
        (error) => error.statusCode === 404
    );
    assert.deepEqual(leaveQuery, { _id: leaveId, tenantId, employeeId });
});

test("employee can atomically cancel their own pending leave", async () => {
    const pendingLeave = { _id: leaveId, tenantId, employeeId, status: "pending" };
    const connection = {
        models: {
            Employee: {
                findOne: () => ({ lean: async () => employee }),
            },
            Leave: {
                findOne: async () => pendingLeave,
                findOneAndUpdate: async (filter, update, options) => {
                    assert.deepEqual(filter, { _id: leaveId, tenantId, employeeId, status: "pending" });
                    assert.deepEqual(update, { $set: { status: "cancelled" } });
                    assert.deepEqual(options, { new: true });
                    return { ...pendingLeave, ...update.$set };
                },
            },
        },
    };

    const cancelledLeave = await cancelLeaveService({
        tenantId,
        tenantConnection: connection,
        leaveId,
        userId,
    });

    assert.equal(cancelledLeave.status, "cancelled");
});

test("employee payroll list ignores requested employee IDs and scopes to the authenticated profile", async () => {
    let payrollQuery;
    const connection = {
        models: {
            Employee: {
                findOne: (filter) => {
                    assert.deepEqual(filter, { tenantId, userId });
                    return { select: () => ({ lean: async () => employee }) };
                },
            },
            Payroll: {
                find: (filter) => {
                    payrollQuery = filter;
                    return { sort: async () => [] };
                },
            },
        },
    };

    await getPayrollsService({
        tenantId,
        tenantConnection: connection,
        userId,
        userRole: "employee",
        employeeId: "507f1f77bcf86cd799439099",
        month: 10,
        year: 2026,
    });

    assert.deepEqual(payrollQuery, { tenantId, employeeId, month: 10, year: 2026 });
});

test("employee cannot view another employee's payroll record", async () => {
    let employeeQuery;
    const payroll = { _id: "507f1f77bcf86cd799439099", tenantId, employeeId: "507f1f77bcf86cd799439098" };
    const connection = {
        models: {
            Payroll: {
                findOne: async (filter) => {
                    assert.deepEqual(filter, { _id: payroll._id, tenantId });
                    return payroll;
                },
            },
            Employee: {
                findOne: (filter) => {
                    employeeQuery = filter;
                    return { select: () => ({ lean: async () => null }) };
                },
            },
        },
    };

    await assert.rejects(
        getPayrollService({
            tenantId,
            tenantConnection: connection,
            payrollId: payroll._id,
            userId,
            userRole: "employee",
        }),
        (error) => error.statusCode === 404
    );
    assert.deepEqual(employeeQuery, {
        _id: payroll.employeeId,
        tenantId,
        userId,
    });
});

test("payroll managers can read tenant payroll records without employee ownership checks", async () => {
    const payroll = { _id: "507f1f77bcf86cd799439099", tenantId };
    const connection = {
        models: {
            Payroll: {
                findOne: async (filter) => {
                    assert.deepEqual(filter, { _id: payroll._id, tenantId });
                    return payroll;
                },
            },
        },
    };

    const result = await getPayrollService({
        tenantId,
        tenantConnection: connection,
        payrollId: payroll._id,
        userRole: "company_owner",
    });

    assert.equal(result, payroll);
});

test("workforce routers expose the requested self-service and HR alias routes", () => {
    const routeSet = (router) => router.stack
        .filter((layer) => layer.route)
        .map(({ route }) => `${Object.keys(route.methods)[0].toUpperCase()} ${route.path}`);

    assert.ok(routeSet(employeeRoutes).includes("GET /me"));
    assert.ok(routeSet(employeeRoutes).includes("PUT /me"));
    assert.ok(routeSet(attendanceRoutes).includes("POST /check-in"));
    assert.ok(routeSet(attendanceRoutes).includes("PUT /check-out"));
    assert.ok(routeSet(attendanceRoutes).includes("GET /my"));
    assert.ok(routeSet(attendanceRoutes).includes("GET /report"));
    assert.ok(routeSet(leaveRoutes).includes("GET /my"));
    assert.ok(routeSet(leaveRoutes).includes("PATCH /:id/approve"));
    assert.ok(routeSet(leaveRoutes).includes("PATCH /:id/reject"));
    assert.ok(routeSet(leaveRoutes).includes("PATCH /:id/cancel"));
});
