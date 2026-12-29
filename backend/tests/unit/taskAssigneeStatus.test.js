import assert from "node:assert/strict";
import test from "node:test";

process.env.MONGODB_URI ||= "mongodb://127.0.0.1/erp_test";
process.env.JWT_ACCESS_SECRET ||= "test-access-secret-with-at-least-32-characters";
process.env.JWT_REFRESH_SECRET ||= "test-refresh-secret-with-at-least-32-characters";

const { default: updateTaskStatus } = await import("../../src/modules/tasks/services/updateTaskStatusService.js");
const { default: updateTask } = await import("../../src/modules/tasks/services/updateTaskService.js");

const taskId = "507f1f77bcf86cd799439011";
const assignedUserId = "507f1f77bcf86cd799439012";
const otherUserId = "507f1f77bcf86cd799439013";
const tenantId = "tenant-one";

const createConnection = ({ employee }) => ({
    models: {
        Task: {
            findOne: async () => ({
                _id: taskId,
                tenantId,
                assigneeId: "507f1f77bcf86cd799439014",
                status: "todo",
                title: "Test task",
                save: async () => {},
            }),
        },
        Employee: {
            findOne: (filter) => ({
                select() {
                    assert.equal(filter.tenantId, tenantId);
                    return this;
                },
                lean: async () => employee,
            }),
        },
        Project: {},
        User: {},
        Milestone: {},
    },
});

test("assigned employee may update their own task status", async () => {
    const result = await updateTaskStatus({
        tenantId,
        tenantConnection: createConnection({
            employee: { _id: "507f1f77bcf86cd799439014" },
        }),
        taskId,
        updatedByUserId: assignedUserId,
        updatedByRole: "employee",
        status: "todo",
    });

    assert.equal(result.status, "todo");
});

test("employee cannot change another employee's task status", async () => {
    await assert.rejects(
        updateTaskStatus({
            tenantId,
            tenantConnection: createConnection({ employee: null }),
            taskId,
            updatedByUserId: otherUserId,
            updatedByRole: "employee",
            status: "done",
        }),
        (error) => error.statusCode === 403 && error.code === "FORBIDDEN"
    );
});

test("assignee cannot use the general task update endpoint to reassign a task", async () => {
    await assert.rejects(
        updateTask({
            tenantId,
            tenantConnection: createConnection({
                employee: { _id: "507f1f77bcf86cd799439014" },
            }),
            taskId,
            updatedByUserId: assignedUserId,
            updatedByRole: "employee",
            assigneeId: "507f1f77bcf86cd799439015",
        }),
        (error) => error.statusCode === 403
            && error.code === "FORBIDDEN"
            && error.errors.fields.includes("assigneeId")
    );
});
