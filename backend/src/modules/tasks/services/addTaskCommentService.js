import mongoose from "mongoose";

import getTenantModel from "../../../core/utils/getTenantModel.js";
import AppError from "../../../core/errors/appError.js";
import { taskSchema } from "../models/taskModel.js";
import { userSchema } from "../../users/models/userModel.js";

const addTaskCommentService = async ({
    tenantId, tenantConnection, taskId, userId, message,
}) => {
    if (!mongoose.Types.ObjectId.isValid(taskId)) {
        throw new AppError("Invalid task ID", 400, "VALIDATION_ERROR");
    }

    if (!mongoose.Types.ObjectId.isValid(userId)) {
        throw new AppError("Invalid user ID", 400, "VALIDATION_ERROR");
    }

    const Task = getTenantModel(tenantConnection, "Task", taskSchema);
    const task = await Task.findOne({ _id: taskId, tenantId });

    if (!task) {
        throw new AppError("Task not found", 404, "NOT_FOUND");
    }

    const User = getTenantModel(tenantConnection, "User", userSchema);
    const user = await User.findOne({ _id: userId, tenantId });

    if (!user) {
        throw new AppError("User not found", 404, "NOT_FOUND");
    }

    task.comments.push({ userId, message });
    return task.save();
};

export default addTaskCommentService;
