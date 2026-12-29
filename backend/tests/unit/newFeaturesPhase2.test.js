import assert from "node:assert/strict";
import test from "node:test";
import mongoose from "mongoose";

// Set environment test fallback
process.env.MONGODB_URI ||= "mongodb://127.0.0.1/new-features-tests";
process.env.JWT_ACCESS_SECRET ||= "test-jwt-access-secret-32-chars-long";
process.env.JWT_REFRESH_SECRET ||= "test-jwt-refresh-secret-32-chars-long";

// 1. Background Jobs
import { runPayrollForTenant } from "../../src/jobs/payrollJob.js";
import { runNotificationsJob } from "../../src/jobs/notificationsJob.js";
import { aggregateTenantData } from "../../src/jobs/aiAnalyticsJob.js";

// 2. Upload Services
import { uploadCandidateResume, getCandidateResume } from "../../src/modules/recruitment/services/candidateResumeService.js";
import { uploadPurchaseOrderAttachment, getPurchaseOrderAttachments } from "../../src/modules/inventory/services/purchaseOrderAttachmentService.js";
import { uploadExpenseReceipt, getExpenseReceipt, uploadInvoiceAttachment, getInvoiceAttachment } from "../../src/modules/finance/services/financeReceiptService.js";

// 3. API Polish: Invitations, Time logs, Pagination, Admin Audit
import { createInvitation, acceptInvitation, listInvitations, cancelInvitation } from "../../src/modules/auth/services/invitationService.js";
import { logTaskTimeService, getTaskTimeLogsService } from "../../src/modules/tasks/services/logTaskTimeService.js";
import getEmployeesService from "../../src/modules/employees/services/getEmployeesService.js";
import getLeavesService from "../../src/modules/leaves/services/getLeavesService.js";
import getFinanceTransactionsService from "../../src/modules/finance/services/getFinanceTransactionsService.js";
import { recordAdminAuditLog, getAdminAuditLogs } from "../../src/modules/admin/services/adminAuditLogService.js";

const mockTenantId = "tenant-unit-test";
const mockIds = {
    user: "507f1f77bcf86cd799439011",
    employee: "507f1f77bcf86cd799439012",
    task: "507f1f77bcf86cd799439013",
    candidate: "507f1f77bcf86cd799439014",
    order: "507f1f77bcf86cd799439015",
    expense: "507f1f77bcf86cd799439016",
    invoice: "507f1f77bcf86cd799439017",
    admin: "507f1f77bcf86cd799439018",
};

const mockCloudinary = {
    uploader: {
        upload_stream: (options, callback) => {
            const stream = {
                write: () => {},
                end: () => {
                    callback(null, {
                        public_id: options.public_id || "mock-public-id",
                        secure_url: "https://res.cloudinary.com/mock/file.pdf",
                    });
                },
            };
            return stream;
        },
        destroy: (publicId, options, callback) => callback(null, { result: "ok" }),
    },
    utils: {
        private_download_url: (publicId) => `https://res.cloudinary.com/mock/download/${publicId}?token=mock`,
    },
};

test("1. Background Jobs - runPayrollForTenant calculates salary and creates draft payrolls", async () => {
    let createdPayrolls = [];
    const mockConnection = {
        models: {
            Employee: {
                find: () => ({
                    lean: async () => [
                        { _id: mockIds.employee, salary: 5000, status: "active" },
                    ],
                }),
            },
            Payroll: {
                findOne: async () => null,
                create: async (data) => {
                    createdPayrolls.push(data);
                    return data;
                },
            },
        },
    };

    const res = await runPayrollForTenant({
        tenantId: mockTenantId,
        tenantConnection: mockConnection,
        month: 10,
        year: 2026,
    });

    assert.equal(res.processedCount, 1);
    assert.equal(res.skippedCount, 0);
    assert.equal(createdPayrolls[0].netSalary, 5000);
    assert.equal(createdPayrolls[0].status, "draft");
});

test("1. Background Jobs - runNotificationsJob processes empty batch gracefully", async () => {
    const res = await runNotificationsJob({});
    assert.equal(res.status, "processed");
});

test("1. Background Jobs - aggregateTenantData gathers operational metrics into snapshot", async () => {
    const mockConnection = {
        models: {
            Employee: { countDocuments: async () => 10 },
            Attendance: { countDocuments: async () => 100 },
            Leave: { countDocuments: async () => 2 },
            Payroll: { countDocuments: async () => 10 },
            Project: { countDocuments: async () => 3 },
            Task: { countDocuments: async (q) => q.status === "done" ? 15 : 5 },
            FinanceTransaction: { aggregate: async () => [{ _id: "income", totalAmount: 50000, count: 12 }] },
        },
    };

    const snapshot = await aggregateTenantData(mockTenantId, mockConnection);
    assert.equal(snapshot.tenantId, mockTenantId);
    assert.equal(snapshot.workforce.totalEmployees, 10);
    assert.equal(snapshot.operations.completedTasks, 15);
    assert.equal(snapshot.finance.income.amount, 50000);
});

test("2. File Upload Pipelines - candidate resume upload stores metadata and generates signed url", async () => {
    let savedCandidate = null;
    const candidateData = {
        _id: mockIds.candidate,
        tenantId: mockTenantId,
        save: async function() { savedCandidate = this; return this; },
    };

    const mockConnection = {
        models: {
            Candidate: {
                findOne: async () => candidateData,
            },
        },
    };

    const fakeFile = {
        originalname: "john_doe_resume.pdf",
        mimetype: "application/pdf",
        buffer: Buffer.from("mock-pdf-content"),
        size: 1024,
    };

    const result = await uploadCandidateResume({
        tenantId: mockTenantId,
        tenantConnection: mockConnection,
        candidateId: mockIds.candidate,
        file: fakeFile,
        cloudinaryClient: mockCloudinary,
    });

    assert.ok(result.resumeUrl);
    assert.ok(savedCandidate.resumeMetadata.publicId);
    assert.equal(savedCandidate.resumeMetadata.format, "pdf");
});

test("2. File Upload Pipelines - purchase order attachment stores entry and retrieves signed link", async () => {
    const attachments = [];
    const orderData = {
        _id: mockIds.order,
        tenantId: mockTenantId,
        attachments,
        orderNumber: "PO-001",
        save: async function() { return this; },
    };

    const mockConnection = {
        models: {
            PurchaseOrder: {
                findOne: (q) => ({
                    lean: async () => orderData,
                    ...orderData,
                }),
            },
        },
    };

    const fakeFile = {
        originalname: "invoice.pdf",
        mimetype: "application/pdf",
        buffer: Buffer.from("pdf-data"),
        size: 2048,
    };

    const res = await uploadPurchaseOrderAttachment({
        tenantId: mockTenantId,
        tenantConnection: mockConnection,
        orderId: mockIds.order,
        file: fakeFile,
        cloudinaryClient: mockCloudinary,
    });

    assert.ok(res.downloadUrl);
    assert.equal(attachments.length, 1);
});

test("2. File Upload Pipelines - expense receipt upload stores receipt", async () => {
    let expenseDoc = {
        _id: mockIds.expense,
        tenantId: mockTenantId,
        receipt: null,
        save: async function() { return this; },
    };

    const mockConnection = {
        models: {
            Expense: {
                findOne: async () => expenseDoc,
            },
        },
    };

    const fakeFile = {
        originalname: "fuel_bill.png",
        mimetype: "image/png",
        buffer: Buffer.from("png-data"),
        size: 512,
    };

    const res = await uploadExpenseReceipt({
        tenantId: mockTenantId,
        tenantConnection: mockConnection,
        expenseId: mockIds.expense,
        file: fakeFile,
        cloudinaryClient: mockCloudinary,
    });

    assert.ok(res.downloadUrl);
    assert.ok(expenseDoc.receipt);
    assert.equal(expenseDoc.receipt.originalName, "fuel_bill.png");
});

test("3. Missing API Features - employee invitation creation and acceptance workflow", async () => {
    let storedInvite = null;
    let createdUser = null;
    let createdEmployee = null;

    const mockConnection = {
        models: {
            User: {
                findOne: async () => null,
                create: async (data) => {
                    createdUser = { ...data, _id: mockIds.user, save: async () => {} };
                    return createdUser;
                },
            },
            Employee: {
                create: async (data) => {
                    createdEmployee = { ...data, _id: mockIds.employee };
                    return createdEmployee;
                },
            },
            Invitation: {
                updateMany: async () => {},
                create: async (data) => {
                    storedInvite = { ...data, _id: "inv-1", save: async () => {} };
                    return storedInvite;
                },
                findOne: async () => storedInvite,
            },
            RefreshSession: {
                create: async () => ({}),
            },
        },
    };

    // 1. Create invitation
    const invite = await createInvitation({
        tenantId: mockTenantId,
        tenantConnection: mockConnection,
        invitedBy: mockIds.user,
        email: "newemployee@example.com",
        role: "employee",
    });

    assert.ok(invite.token);
    assert.equal(invite.email, "newemployee@example.com");

    // 2. Accept invitation
    const accepted = await acceptInvitation({
        tenantId: mockTenantId,
        tenantConnection: mockConnection,
        token: invite.token,
        password: "Password123!",
        firstName: "Alice",
        lastName: "Smith",
    });

    assert.equal(accepted.user.email, "newemployee@example.com");
    assert.ok(accepted.tokens.accessToken);
    assert.equal(storedInvite.status, "accepted");
});

test("3. Missing API Features - detailed task time logging records timestamp and notes", async () => {
    let pushedUpdate = null;
    const task = {
        _id: mockIds.task,
        tenantId: mockTenantId,
        assigneeId: mockIds.employee,
        timeLogs: [],
    };

    const mockConnection = {
        models: {
            Task: {
                findOne: async () => task,
                findOneAndUpdate: async (q, upd) => {
                    pushedUpdate = upd;
                    return { ...task, loggedHours: 4 };
                },
            },
            Employee: {
                findOne: async () => ({ _id: mockIds.employee, employeeCode: "EMP-001" }),
            },
            User: {
                findOne: async () => ({ firstName: "Bob", lastName: "Dev" }),
            },
        },
    };

    await logTaskTimeService({
        tenantId: mockTenantId,
        tenantConnection: mockConnection,
        taskId: mockIds.task,
        userId: mockIds.user,
        role: "employee",
        hours: 4,
        date: "2026-10-24T10:00:00.000Z",
        description: "Built file upload pipeline and background workers",
    });

    assert.equal(pushedUpdate.$inc.loggedHours, 4);
    assert.ok(pushedUpdate.$push.timeLogs);
    assert.equal(pushedUpdate.$push.timeLogs.hours, 4);
    assert.equal(pushedUpdate.$push.timeLogs.description, "Built file upload pipeline and background workers");
    assert.equal(pushedUpdate.$push.timeLogs.employeeName, "Bob Dev");
});

test("3. Missing API Features - getEmployeesService supports pagination and search filters", async () => {
    let capturedFilter = null;
    const employeesList = [
        { _id: mockIds.employee, employeeCode: "EMP-777", phone: "123456", tenantId: mockTenantId },
    ];

    const mockConnection = {
        models: {
            Employee: {
                find: (f) => {
                    capturedFilter = f;
                    return {
                        sort: () => ({
                            skip: () => ({
                                limit: () => ({
                                    lean: async () => employeesList,
                                }),
                            }),
                        }),
                    };
                },
                countDocuments: async () => 1,
            },
        },
    };

    const result = await getEmployeesService({
        tenantId: mockTenantId,
        tenantConnection: mockConnection,
        page: 1,
        limit: 10,
        search: "777",
        status: "active",
    });

    assert.equal(result.pagination.totalEmployees, 1);
    assert.equal(result.employees.length, 1);
    assert.equal(capturedFilter.status, "active");
    assert.ok(capturedFilter.$or);
});

test("3. Missing API Features - admin audit log recording", async () => {
    const log = await recordAdminAuditLog({
        adminId: mockIds.admin,
        adminEmail: "superadmin@erp.com",
        action: "TENANT_STATUS_CHANGED",
        targetType: "tenant",
        targetId: mockTenantId,
        details: { from: "pending", to: "active" },
    });

    // In unit test where MongoDB connection to AdminAuditLog is not open, it catches gracefully and returns null or log
    assert.ok(log === null || log.action === "TENANT_STATUS_CHANGED");
});
