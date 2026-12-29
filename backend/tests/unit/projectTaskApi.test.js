import assert from "node:assert/strict";
import test from "node:test";

const { default: getProjectTasksService } = await import("../../src/modules/projects/services/getProjectTasksService.js");
const { default: getTasksService } = await import("../../src/modules/tasks/services/getTasksService.js");
const { default: getProjectTeamService } = await import("../../src/modules/projects/services/getProjectTeamService.js");
const { default: addProjectTeamMemberService } = await import("../../src/modules/projects/services/addProjectTeamMemberService.js");
const { default: createProjectMilestoneService } = await import("../../src/modules/projects/services/createProjectMilestoneService.js");
const { default: getProjectMilestonesService } = await import("../../src/modules/projects/services/getProjectMilestonesService.js");
const { default: addTaskCommentService } = await import("../../src/modules/tasks/services/addTaskCommentService.js");
const { default: logTaskTimeService } = await import("../../src/modules/tasks/services/logTaskTimeService.js");
const { default: createMilestoneValidator } = await import("../../src/modules/projects/validators/createMilestoneValidator.js");
const { default: createTaskCommentValidator } = await import("../../src/modules/tasks/validators/createTaskCommentValidator.js");
const { default: logTaskTimeValidator } = await import("../../src/modules/tasks/validators/logTaskTimeValidator.js");

const ids = {
    project: "507f1f77bcf86cd799439011",
    foreignProject: "507f1f77bcf86cd799439012",
    employee: "507f1f77bcf86cd799439013",
    user: "507f1f77bcf86cd799439014",
    task: "507f1f77bcf86cd799439015",
    milestone: "507f1f77bcf86cd799439016",
};

const operationalError = (statusCode) => (error) => error.statusCode === statusCode;

test("project task listing verifies the tenant-owned project and scopes tasks", async () => {
    const calls = [];
    const connection = {
        models: {
            Project: {
                findOne: async (filter) => filter.tenantId === "tenant-a" && filter._id === ids.project ? { _id: ids.project } : null,
            },
            Task: {
                find: (filter) => {
                    calls.push(filter);
                    return { sort: async () => [{ _id: ids.task, tenantId: filter.tenantId }] };
                },
            },
        },
    };

    const tasks = await getProjectTasksService({
        tenantId: "tenant-a",
        tenantConnection: connection,
        projectId: ids.project,
    });

    assert.equal(tasks.length, 1);
    assert.deepEqual(calls[0], { projectId: ids.project, tenantId: "tenant-a" });
    await assert.rejects(
        getProjectTasksService({
            tenantId: "tenant-b",
            tenantConnection: connection,
            projectId: ids.project,
        }),
        operationalError(404)
    );
});

test("employee task list ignores an arbitrary assignee filter and returns only their own tasks", async () => {
    let taskFilter;
    const connection = {
        models: {
            Employee: {
                findOne: (filter) => {
                    assert.deepEqual(filter, { tenantId: "tenant-a", userId: ids.user });
                    return { select: () => ({ lean: async () => ({ _id: ids.employee }) }) };
                },
            },
            Task: {
                find: (filter) => {
                    taskFilter = filter;
                    return { sort: async () => [] };
                },
            },
        },
    };

    await getTasksService({
        tenantId: "tenant-a",
        tenantConnection: connection,
        userId: ids.user,
        userRole: "employee",
        assigneeId: ids.foreignProject,
    });

    assert.deepEqual(taskFilter, { tenantId: "tenant-a", assigneeId: ids.employee });
});

test("employee task list rejects users without a linked employee profile", async () => {
    const connection = {
        models: {
            Employee: {
                findOne: () => ({ select: () => ({ lean: async () => null }) }),
            },
            Task: {
                find: () => {
                    throw new Error("Task query must not run without an employee profile");
                },
            },
        },
    };

    await assert.rejects(
        getTasksService({
            tenantId: "tenant-a",
            tenantConnection: connection,
            userId: ids.user,
            userRole: "employee",
        }),
        operationalError(404)
    );
});

test("adding a project team member validates tenant ownership and does not duplicate membership", async () => {
    const project = { _id: ids.project, teamMembers: [] };
    let updateFilter;
    let update;
    const connection = {
        models: {
            Project: {
                findOne: async (filter) => filter.tenantId === "tenant-a" ? project : null,
                findOneAndUpdate: async (filter, updateData) => {
                    updateFilter = filter;
                    update = updateData;
                    project.teamMembers.push(updateData.$addToSet.teamMembers);
                    return project;
                },
            },
            Employee: {
                findOne: async (filter) => filter.tenantId === "tenant-a" && filter._id === ids.employee ? { _id: ids.employee } : null,
            },
        },
    };

    const updated = await addProjectTeamMemberService({
        tenantId: "tenant-a",
        tenantConnection: connection,
        projectId: ids.project,
        employeeId: ids.employee,
    });

    assert.equal(updated.teamMembers.length, 1);
    assert.deepEqual(updateFilter, { _id: ids.project, tenantId: "tenant-a" });
    assert.deepEqual(update.$addToSet, { teamMembers: ids.employee });
    await assert.rejects(
        addProjectTeamMemberService({
            tenantId: "tenant-b",
            tenantConnection: connection,
            projectId: ids.project,
            employeeId: ids.employee,
        }),
        operationalError(404)
    );
});

test("project team and milestone listings are tenant-scoped and limit team fields", async () => {
    const teamFilter = { tenantId: "tenant-a", _id: { $in: [ids.employee] } };
    let selectedEmployeeFields;
    let milestoneFilter;
    const connection = {
        models: {
            Project: {
                findOne: async (filter) => filter.tenantId === "tenant-a"
                    ? { _id: ids.project, teamMembers: [ids.employee] }
                    : null,
            },
            Employee: {
                find: (filter) => ({
                    select: async (fields) => {
                        assert.deepEqual(filter, teamFilter);
                        selectedEmployeeFields = fields;
                        return [{ _id: ids.employee }];
                    },
                }),
            },
            Milestone: {
                find: (filter) => {
                    milestoneFilter = filter;
                    return { sort: async () => [{ _id: ids.milestone }] };
                },
            },
        },
    };

    const team = await getProjectTeamService({
        tenantId: "tenant-a",
        tenantConnection: connection,
        projectId: ids.project,
    });
    const milestones = await getProjectMilestonesService({
        tenantId: "tenant-a",
        tenantConnection: connection,
        projectId: ids.project,
    });

    assert.equal(team[0]._id, ids.employee);
    assert.doesNotMatch(selectedEmployeeFields, /salary/);
    assert.deepEqual(milestoneFilter, { projectId: ids.project, tenantId: "tenant-a" });
    assert.equal(milestones[0]._id, ids.milestone);
});

test("milestones are created with tenant and project ownership only", async () => {
    const created = [];
    const connection = {
        models: {
            Project: {
                findOne: async (filter) => filter.tenantId === "tenant-a" ? { _id: ids.project } : null,
            },
            Milestone: {
                create: async (data) => {
                    created.push(data);
                    return data;
                },
            },
        },
    };

    const dueDate = new Date("2026-11-01T00:00:00.000Z");
    const milestone = await createProjectMilestoneService({
        tenantId: "tenant-a",
        tenantConnection: connection,
        projectId: ids.project,
        title: "Release",
        dueDate,
    });

    assert.equal(milestone.tenantId, "tenant-a");
    assert.equal(milestone.projectId, ids.project);
    assert.equal(milestone.dueDate, dueDate);
    await assert.rejects(
        createProjectMilestoneService({
            tenantId: "tenant-b",
            tenantConnection: connection,
            projectId: ids.project,
            title: "Foreign milestone",
        }),
        operationalError(404)
    );
    assert.equal(created.length, 1);
});

test("task comments use the authenticated tenant user, not a submitted user ID", async () => {
    const task = {
        comments: [],
        save: async () => task,
    };
    let taskFilter;
    let userFilter;
    const connection = {
        models: {
            Task: {
                findOne: async (filter) => {
                    taskFilter = filter;
                    return filter.tenantId === "tenant-a" ? task : null;
                },
            },
            User: {
                findOne: async (filter) => {
                    userFilter = filter;
                    return filter.tenantId === "tenant-a" ? { _id: ids.user } : null;
                },
            },
        },
    };

    await addTaskCommentService({
        tenantId: "tenant-a",
        tenantConnection: connection,
        taskId: ids.task,
        userId: ids.user,
        message: "Looks good",
    });

    assert.deepEqual(taskFilter, { _id: ids.task, tenantId: "tenant-a" });
    assert.deepEqual(userFilter, { _id: ids.user, tenantId: "tenant-a" });
    assert.deepEqual(task.comments, [{ userId: ids.user, message: "Looks good" }]);
    await assert.rejects(
        addTaskCommentService({
            tenantId: "tenant-b",
            tenantConnection: connection,
            taskId: ids.task,
            userId: ids.user,
            message: "No access",
        }),
        operationalError(404)
    );
});

test("task time logging permits the assignee and project manager and increments logged hours", async () => {
    let filter;
    let update;
    const task = { assigneeId: ids.employee };
    const connection = {
        models: {
            Task: {
                findOne: async (query) => query.tenantId === "tenant-a" ? task : null,
                findOneAndUpdate: async (query, updateData) => {
                    filter = query;
                    update = updateData;
                    return { ...task, loggedHours: 3.5 };
                },
            },
            Employee: {
                findOne: async (query) => query.tenantId === "tenant-a" ? { _id: ids.employee } : null,
            },
        },
    };

    await logTaskTimeService({
        tenantId: "tenant-a",
        tenantConnection: connection,
        taskId: ids.task,
        userId: ids.user,
        role: "employee",
        hours: 1.5,
    });

    assert.deepEqual(filter, { _id: ids.task, tenantId: "tenant-a", assigneeId: ids.employee });
    assert.deepEqual(update, { $inc: { loggedHours: 1.5 } });

    await logTaskTimeService({
        tenantId: "tenant-a",
        tenantConnection: connection,
        taskId: ids.task,
        userId: ids.user,
        role: "project_manager",
        hours: 2,
    });
    assert.deepEqual(filter, { _id: ids.task, tenantId: "tenant-a" });
    assert.deepEqual(update, { $inc: { loggedHours: 2 } });

    connection.models.Employee.findOne = async () => ({ _id: ids.foreignProject });
    await assert.rejects(
        logTaskTimeService({
            tenantId: "tenant-a",
            tenantConnection: connection,
            taskId: ids.task,
            userId: ids.user,
            role: "employee",
            hours: 1,
        }),
        operationalError(403)
    );
});

test("project and task interaction payload validators reject empty or invalid inputs", () => {
    assert.equal(createMilestoneValidator.safeParse({ title: "  Release  " }).success, true);
    assert.equal(createMilestoneValidator.safeParse({ title: " " }).success, false);
    assert.equal(createTaskCommentValidator.safeParse({ message: "  Update  " }).success, true);
    assert.equal(createTaskCommentValidator.safeParse({ message: "" }).success, false);
    assert.equal(logTaskTimeValidator.safeParse({ hours: 0.5 }).success, true);
    assert.equal(logTaskTimeValidator.safeParse({ hours: 0 }).success, false);
});
