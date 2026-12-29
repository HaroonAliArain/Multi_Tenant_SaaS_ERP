import getTenantModel from "../../../core/utils/getTenantModel.js";
import logger from "../../../core/utils/logger.js";

import { employeeSchema } from "../../employees/models/employeeModel.js";
import { projectSchema } from "../../projects/models/projectModel.js";
import createNotificationService from "../../notifications/services/createNotificationService.js";

const notifyTaskParticipants = async ({
    tenantId,
    tenantConnection,
    task,
    actorUserId,
    title,
    message,
}) => {
    try {
        const Project = getTenantModel(tenantConnection, "Project", projectSchema);
        const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);

        const project = await Project.findOne({
            _id: task.projectId,
            tenantId,
        }).select("managerId teamMembers");

        const employeeIds = [
            task.assigneeId,
            task.reporterId,
            ...(project?.teamMembers || []),
        ]
            .filter(Boolean)
            .map((employeeId) => employeeId.toString());

        const employees = employeeIds.length
            ? await Employee.find({
                _id: { $in: [...new Set(employeeIds)] },
                tenantId,
            }).select("userId")
            : [];

        const recipientIds = new Set([
            project?.managerId?.toString(),
            ...employees.map((employee) => employee.userId?.toString()),
        ].filter((userId) => userId && userId !== actorUserId?.toString()));

        const results = await Promise.allSettled(
            [...recipientIds].map((userId) => createNotificationService({
                tenantId,
                tenantConnection,
                userId,
                title,
                message,
                type: "task",
                referenceId: task._id,
                referenceType: "Task",
            }))
        );

        results.forEach((result, index) => {
            if (result.status === "rejected") {
                logger.error("Failed to create task notification", {
                    tenantId,
                    taskId: task._id,
                    recipientId: [...recipientIds][index],
                    error: result.reason instanceof Error
                        ? result.reason.message
                        : String(result.reason),
                });
            }
        });
    } catch (error) {
        logger.error("Failed to resolve task notification recipients", {
            tenantId,
            taskId: task._id,
            error: error instanceof Error ? error.message : String(error),
        });
    }
};

export default notifyTaskParticipants;
