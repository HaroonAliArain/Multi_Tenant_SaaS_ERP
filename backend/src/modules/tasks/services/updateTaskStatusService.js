import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { taskSchema } from "../models/taskModel.js";
import { employeeSchema } from "../../employees/models/employeeModel.js";
import notifyTaskParticipants from "./notifyTaskParticipants.js";

const updateTaskStatusService = async ({
    tenantId, tenantConnection, taskId, updatedByUserId, updatedByRole, status
}) => {
    const Task = getTenantModel(tenantConnection, "Task", taskSchema);

    const task = await Task.findOne({ _id: taskId, tenantId });

    if (!task) {
        throw new AppError(
            "Task not found",
            404,
            "NOT_FOUND"
        );
    }

    if (!["company_owner", "project_manager"].includes(updatedByRole)) {
        const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);
        const assignee = await Employee.findOne({
            _id: task.assigneeId,
            tenantId,
            userId: updatedByUserId,
        }).select("_id").lean();
        if (!assignee) {
            throw new AppError(
                "Only the assigned employee or a project manager can update task status",
                403,
                "FORBIDDEN"
            );
        }
    }

    if (task.status === status) {
        return task;
    }

    task.status = status;

    await task.save();

    await notifyTaskParticipants({
        tenantId,
        tenantConnection,
        task,
        actorUserId: updatedByUserId,
        title: "Task Status Updated",
        message: `The status of "${task.title}" has been changed to ${status}.`,
    });

    return task;
};

export default updateTaskStatusService;
