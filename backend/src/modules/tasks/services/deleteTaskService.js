import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";

import { taskSchema } from "../models/taskModel.js";

const deleteTaskService = async ({
    tenantId, tenantConnection, taskId
}) => {
    const Task = getTenantModel(tenantConnection, "Task", taskSchema);

    const task = await Task.findOneAndDelete({ _id: taskId, tenantId });

    if (!task) {
        throw new AppError(
            "Task not found",
            404,
            "NOT_FOUND"
        );
    }

    return task;
};

export default deleteTaskService;