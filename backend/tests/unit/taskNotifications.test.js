import assert from "node:assert/strict";
import test from "node:test";

process.env.MONGODB_URI ||= "mongodb://127.0.0.1/test";
process.env.JWT_ACCESS_SECRET ||= "test-access-secret-with-at-least-32-characters";
process.env.JWT_REFRESH_SECRET ||= "test-refresh-secret-with-at-least-32-characters";

const { default: notifyTaskParticipants } = await import("../../src/modules/tasks/services/notifyTaskParticipants.js");
const { setSocketIO } = await import("../../src/sockets/notificationEmitter.js");

const ids = {
    actor: "507f1f77bcf86cd799439011",
    manager: "507f1f77bcf86cd799439012",
    assigneeUser: "507f1f77bcf86cd799439013",
    reporterUser: "507f1f77bcf86cd799439014",
    teamMemberUser: "507f1f77bcf86cd799439015",
    assigneeEmployee: "507f1f77bcf86cd799439021",
    reporterEmployee: "507f1f77bcf86cd799439022",
    teamMemberEmployee: "507f1f77bcf86cd799439023",
    project: "507f1f77bcf86cd799439031",
    task: "507f1f77bcf86cd799439032",
};

test("sends tenant-scoped task notifications to involved users except the actor", async () => {
    const notifications = [];
    const emittedNotifications = [];
    const project = {
        managerId: ids.actor,
        teamMembers: [ids.teamMemberEmployee],
    };
    const employees = [
        { _id: ids.assigneeEmployee, userId: ids.assigneeUser },
        { _id: ids.reporterEmployee, userId: ids.reporterUser },
        { _id: ids.teamMemberEmployee, userId: ids.teamMemberUser },
    ];
    const connection = {
        models: {
            Project: {
                findOne: (filter) => ({
                    select: async () => filter.tenantId === "tenant-one" ? project : null,
                }),
            },
            Employee: {
                find: (filter) => ({
                    select: async () => employees.filter((employee) =>
                        filter.tenantId === "tenant-one"
                        && filter._id.$in.includes(employee._id)
                    ),
                }),
            },
            User: {
                findOne: async (filter) => ({ _id: filter._id }),
            },
            Notification: {
                create: async (notification) => {
                    notifications.push(notification);
                    return notification;
                },
            },
        },
    };

    setSocketIO({
        to: (room) => ({
            emit: (event, notification) => emittedNotifications.push({ room, event, notification }),
        }),
    });

    await notifyTaskParticipants({
        tenantId: "tenant-one",
        tenantConnection: connection,
        task: {
            _id: ids.task,
            projectId: ids.project,
            assigneeId: ids.assigneeEmployee,
            reporterId: ids.reporterEmployee,
            title: "Prepare release",
        },
        actorUserId: ids.actor,
        title: "Task Updated",
        message: "Prepare release was updated.",
    });

    assert.deepEqual(
        notifications.map((notification) => notification.userId).sort(),
        [ids.assigneeUser, ids.reporterUser, ids.teamMemberUser].sort()
    );
    assert.ok(notifications.every((notification) =>
        notification.tenantId === "tenant-one"
        && notification.type === "task"
        && notification.referenceId === ids.task
    ));
    assert.ok(emittedNotifications.every(({ event }) => event === "notification:new"));
});
