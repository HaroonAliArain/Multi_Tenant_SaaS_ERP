import test from "node:test";
import assert from "node:assert/strict";
import {
    createInvoice,
    sendInvoice,
} from "../../src/modules/finance/services/financeResourcesService.js";
import {
    listAdminPayments, listAdminSubscriptions,
} from "../../src/modules/admin/services/adminBillingService.js";
import {
    createInvoiceValidator,
} from "../../src/modules/finance/validators/financeResourceValidators.js";
import {
    createAdminPlanValidator,
} from "../../src/modules/admin/validators/adminBillingValidators.js";

const fakeConnection = (models) => ({ models, model: (name) => models[name] });

test("tenant invoice creation calculates totals from validated line items", async () => {
    let created;
    const connection = fakeConnection({
        Invoice: { create: async (data) => { created = data; return data; } },
    });
    const data = {
        invoiceNumber: "INV-1",
        customerName: "Customer",
        customerEmail: "billing@example.test",
        items: [{ description: "Service", quantity: 2, unitPrice: 30 }],
        tax: 5,
        issueDate: new Date("2026-01-01"),
        dueDate: new Date("2026-01-31"),
    };
    const parsed = createInvoiceValidator.parse(data);
    await createInvoice({ tenantId: "tenant-a", tenantConnection: connection, createdBy: "user-id", ...parsed });
    assert.equal(created.tenantId, "tenant-a");
    assert.equal(created.subtotal, 60);
    assert.equal(created.total, 65);
    assert.equal(created.status, "draft");
});

test("invoice sending reports missing app mailer configuration and does not change invoice", async () => {
    const invoice = {
        status: "draft",
        customerEmail: "billing@example.test",
        save: async () => { throw new Error("should not save"); },
    };
    const connection = fakeConnection({
        Invoice: { findOne: async (filter) => {
            assert.equal(filter.tenantId, "tenant-a");
            return invoice;
        } },
    });
    await assert.rejects(
        sendInvoice({
            tenantId: "tenant-a",
            tenantConnection: connection,
            id: "64c000000000000000000001",
            mailerConfigured: () => false,
            enqueueEmails: async () => { throw new Error("must not enqueue emails"); },
        }),
        (error) => error.code === "EMAIL_NOT_CONFIGURED" && error.statusCode === 503,
    );
    assert.equal(invoice.status, "draft");
});

test("admin payment listings filter and paginate platform payment records", async () => {
    let selectedFilter;
    let selectedSkip;
    let selectedLimit;
    const query = {
        sort() { return this; },
        skip(value) { selectedSkip = value; return this; },
        limit(value) { selectedLimit = value; return this; },
        lean: async () => [{ tenantId: "tenant-a", status: "paid" }],
    };
    const paymentModel = {
        find(filter) { selectedFilter = filter; return query; },
        countDocuments: async () => 11,
    };
    const result = await listAdminPayments({
        page: "2", limit: "5", status: "paid", tenantId: "tenant-a", paymentModel,
    });
    assert.deepEqual(selectedFilter, { status: "paid", tenantId: "tenant-a" });
    assert.equal(selectedSkip, 5);
    assert.equal(selectedLimit, 5);
    assert.equal(result.pagination.pages, 3);
    await assert.rejects(listAdminPayments({ page: 1, limit: 101, paymentModel }), (error) => error.code === "VALIDATION_ERROR");
});

test("admin subscription listing resolves each tenant's own subscription collection", async () => {
    let subscriptionFilter;
    const tenantModel = {
        find: () => ({
            select() { return this; },
            lean: async () => [{ tenantId: "tenant-a", companyName: "A", databaseName: "db-a" }],
        }),
    };
    const connection = fakeConnection({
        Subscription: {
            find: (filter) => {
                subscriptionFilter = filter;
                return { lean: async () => [{ tenantId: "tenant-a", status: "active", createdAt: new Date("2026-01-01") }] };
            },
        },
    });
    const result = await listAdminSubscriptions({
        status: "active",
        page: "1",
        limit: "10",
        tenantModel,
        tenantConnectionResolver: async (databaseName) => {
            assert.equal(databaseName, "db-a");
            return connection;
        },
    });
    assert.deepEqual(subscriptionFilter, { tenantId: "tenant-a", status: "active" });
    assert.equal(result.items[0].tenant.companyName, "A");
    assert.equal(result.pagination.total, 1);
});

test("plan creation validator rejects negative pricing and malformed slugs", () => {
    const validPlan = {
        name: "Team", slug: "team-plan", price: 20, billingCycle: "monthly", limits: { maxEmployees: 10 },
    };
    assert.equal(createAdminPlanValidator.safeParse(validPlan).success, true);
    assert.equal(createAdminPlanValidator.safeParse({ ...validPlan, price: -1 }).success, false);
    assert.equal(createAdminPlanValidator.safeParse({ ...validPlan, slug: "Team Plan" }).success, false);
});
